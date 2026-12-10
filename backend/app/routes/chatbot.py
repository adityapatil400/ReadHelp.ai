import json
from typing import Dict, List, Literal
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.config import settings
from app.database.session import get_db
from app.models.entities import Book, ChatMessage, to_utc_iso
from app.schemas.dto import ChatCitationOut, ChatMessageOut, ChatRequestIn, RetrievedChunk
from app.services.groq_service import stream_rag_answer, validate_answer_support
from app.services.rag_service import is_deictic_page_query, retrieve_relevant_chunks

router = APIRouter(prefix="/chatbot", tags=["chatbot"])


@router.get("/history/{book_id}", response_model=List[ChatMessageOut])
def get_history(book_id: str, db: Session = Depends(get_db)):
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.book_id == book_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return [
        ChatMessageOut(
            id=r.id,
            role=r.role,  # type: ignore[arg-type]
            content=r.content,
            createdAt=to_utc_iso(r.created_at),
            citations=[
                ChatCitationOut(**c) for c in json.loads(r.citations_json or "[]")
            ],
            grounding=r.grounding,
        )
        for r in rows
    ]


@router.delete("/history/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def clear_history(book_id: str, db: Session = Depends(get_db)):
    db.query(ChatMessage).filter(ChatMessage.book_id == book_id).delete()
    db.commit()
    return None


@router.post("/stream")
def stream_chat(payload: ChatRequestIn, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == payload.book_id).first()
    if not book and not payload.selected_text:
        raise HTTPException(
            status_code=404,
            detail="Selected book not found. Please open a valid PDF book first.",
        )

    pages = json.loads(book.pages_json or "[]") if book else []
    book_title = book.title if book else "Selected English Book"
    active_page = payload.current_page or (book.current_page if book else 1)

    # Level 1 Retrieval (strictly scoped to payload.book_id)
    chunks: List[RetrievedChunk] = []
    if book:
        chunks = retrieve_relevant_chunks(
            book_id=book.id,
            query=payload.message,
            pages_fallback=pages,
            top_k=4,
            current_page=active_page,
        )

    if payload.selected_text and not any(
        payload.selected_text[:80] in c["text"] for c in chunks
    ):
        chunks.insert(
            0,
            {
                "pageNumber": active_page,
                "text": payload.selected_text,
            },
        )

    deictic = is_deictic_page_query(payload.message) or bool(payload.selected_text)

    # Level 2 Validation: Verify topic existence & whether PDF details actually support answering
    support_level: Literal["supported", "partial", "unsupported"]
    supported_pages: List[int]
    missing_details: str
    support_level, supported_pages, missing_details = validate_answer_support(
        user_query=payload.message,
        retrieved_chunks=chunks,
        is_deictic=deictic,
    )

    if support_level == "unsupported" or not chunks:
        verified_chunks: List[RetrievedChunk] = []
        citations: List[Dict[str, object]] = []
        grounding = "not_found"
    else:
        allowed_pages = set(supported_pages)
        verified_chunks = [c for c in chunks if c["pageNumber"] in allowed_pages]
        if not verified_chunks:
            verified_chunks = chunks

        # Source verification: deduplicate citations strictly across verified supporting pages
        citations = []
        seen_pages = set()
        for c in verified_chunks:
            p_num = c["pageNumber"]
            if p_num not in seen_pages:
                seen_pages.add(p_num)
                citations.append({"pageNumber": p_num, "excerpt": c["text"][:160]})

        if not settings.groq_configured:
            grounding = "demo"
        elif support_level == "partial":
            grounding = "partial"
        else:
            grounding = "book"

    # Isolate recent conversation history strictly to this book (skip prior refusals)
    history_payload: List[Dict[str, str]] = []
    if book:
        recent_rows = (
            db.query(ChatMessage)
            .filter(
                ChatMessage.book_id == book.id,
                ChatMessage.grounding != "not_found",
            )
            .order_by(ChatMessage.created_at.desc())
            .limit(4)
            .all()
        )
        for r in reversed(recent_rows):
            history_payload.append({"role": r.role, "content": r.content})

        user_msg = ChatMessage(
            book_id=book.id,
            role="user",
            content=payload.message,
            citations_json="[]",
            grounding=grounding,
        )
        db.add(user_msg)
        db.commit()

    def event_stream():
        meta_event = {
            "type": "meta",
            "citations": citations,
            "grounding": grounding,
        }
        yield f"data: {json.dumps(meta_event)}\n\n"

        accumulated: List[str] = []
        try:
            for token in stream_rag_answer(
                book_title=book_title,
                user_query=payload.message,
                native_language=payload.native_language,
                retrieved_chunks=verified_chunks,
                current_page=active_page,
                selected_text=payload.selected_text,
                conversation_history=history_payload,
                support_level=support_level,
                missing_details=missing_details,
            ):
                accumulated.append(token)
                yield f"data: {json.dumps({'type': 'token', 'content': token})}\n\n"

            if book:
                assistant_msg = ChatMessage(
                    book_id=book.id,
                    role="assistant",
                    content="".join(accumulated).strip(),
                    citations_json=json.dumps(citations),
                    grounding=grounding,
                )
                db.add(assistant_msg)
                db.commit()

            yield "data: [DONE]\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'message': str(exc)})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")

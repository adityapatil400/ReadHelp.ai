import json
import re
from pathlib import Path
from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Book, to_utc_iso, utc_now
from app.schemas.dto import BookOut, BookRenameIn
from app.services.pdf_service import process_saved_pdf, validate_and_save_pdf
from app.services.rag_service import delete_book_index, index_book_in_chroma

router = APIRouter(prefix="/books", tags=["books"])

COVER_COLORS = [
    "from-indigo-500 to-purple-600",
    "from-violet-500 to-fuchsia-600",
    "from-blue-500 to-indigo-600",
    "from-emerald-500 to-teal-600",
    "from-amber-500 to-orange-600",
]


def serialize_book(book: Book) -> BookOut:
    return BookOut(
        id=book.id,
        title=book.title,
        author=book.author,
        coverColor=book.cover_color,
        coverThumbnail=book.cover_thumbnail,
        totalPages=book.total_pages,
        currentPage=book.current_page,
        progressPercent=book.progress_percent,
        lastOpenedAt=to_utc_iso(book.last_opened_at),
        createdAt=to_utc_iso(book.created_at),
        fileSizeBytes=book.file_size_bytes,
        bookmarks=json.loads(book.bookmarks_json or "[]"),
        pages=json.loads(book.pages_json or "[]"),
        ragIndexed=book.rag_indexed,
        completed=book.completed,
    )


@router.get("", response_model=List[BookOut])
def list_books(db: Session = Depends(get_db)):
    rows = db.query(Book).order_by(Book.last_opened_at.desc()).all()
    return [serialize_book(b) for b in rows]


@router.post("/upload", response_model=BookOut, status_code=status.HTTP_201_CREATED)
async def upload_book(
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    author: Optional[str] = Form(None),
    cover_thumbnail: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    saved_path, size_bytes = await validate_and_save_pdf(file)
    try:
        processed = process_saved_pdf(
            saved_path,
            file.filename or "book.pdf",
            title_override=title,
            author_override=author,
        )
    except Exception:
        saved_path.unlink(missing_ok=True)
        raise

    existing_count = db.query(Book).count()
    total_pages = processed["total_pages"]

    book = Book(
        title=processed["title"],
        author=processed["author"],
        cover_color=COVER_COLORS[existing_count % len(COVER_COLORS)],
        cover_thumbnail=cover_thumbnail,
        file_path=str(saved_path),
        file_size_bytes=size_bytes,
        total_pages=total_pages,
        current_page=1,
        progress_percent=round((1 / max(1, total_pages)) * 100),
        completed=(total_pages == 1),
        bookmarks_json="[]",
        pages_json=json.dumps(processed["pages"]),
        rag_indexed=False,
        last_opened_at=utc_now(),
    )
    db.add(book)
    db.commit()
    db.refresh(book)

    rag_ok = index_book_in_chroma(book.id, processed["pages"])
    if rag_ok:
        book.rag_indexed = True
        db.commit()
        db.refresh(book)

    return serialize_book(book)


@router.get("/{book_id}", response_model=BookOut)
def get_book(book_id: str, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")
    return serialize_book(book)


@router.get("/{book_id}/file")
def get_book_pdf_file(
    book_id: str,
    download: bool = Query(False),
    db: Session = Depends(get_db),
):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")
    file_path = Path(book.file_path)
    if not file_path.exists() or not file_path.is_file():
        raise HTTPException(status_code=404, detail="Original PDF file not found on disk.")

    safe_stem = re.sub(r"[^a-zA-Z0-9._-]+", "_", book.title or "book").strip("_") or "book"
    filename = f"{safe_stem}.pdf"
    disposition = "attachment" if download else "inline"
    return FileResponse(
        path=str(file_path),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'{disposition}; filename="{filename}"',
            "Cache-Control": "private, max-age=3600",
        },
    )


@router.patch("/{book_id}", response_model=BookOut)
def rename_book(
    book_id: str,
    payload: BookRenameIn,
    db: Session = Depends(get_db),
):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")
    book.title = payload.title.strip()
    if payload.author is not None:
        book.author = payload.author.strip() or book.author
    db.commit()
    db.refresh(book)
    return serialize_book(book)


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(book_id: str, db: Session = Depends(get_db)):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")
    file_path = Path(book.file_path)
    if file_path.exists():
        file_path.unlink(missing_ok=True)
    delete_book_index(book.id)
    db.delete(book)
    db.commit()
    return None

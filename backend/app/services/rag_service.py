import re
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple, Union
from app.config import settings
from app.schemas.dto import RetrievedChunk
from app.services.embedding_service import embed_query, embed_texts
from app.services.text_extraction import chunk_pages

_chroma_client = None

_QUERY_STOPWORDS: Set[str] = {
    "what", "when", "where", "which", "who", "whom", "whose", "why", "how",
    "this", "that", "these", "those", "with", "from", "into", "about", "explain",
    "describe", "tell", "give", "compare", "difference", "between", "different",
    "types", "type", "example", "examples", "simple", "english", "translate",
    "marathi", "hindi", "summarize", "summary", "chapter", "page", "paragraph",
    "sentence", "topic", "mean", "meaning", "does", "offered", "offer", "are",
    "the", "and", "for", "you", "your", "can", "could", "would", "should",
    "please", "book", "is", "am", "was", "were", "be", "been", "being", "do",
    "did", "has", "have", "had", "of", "in", "on", "at", "to", "by", "as",
    "or", "an", "if", "so", "no", "not", "it", "its", "we", "my", "me", "us",
    "he", "she", "they", "them", "their", "vs", "versus", "using", "use",
    "used", "make", "get", "understand", "help", "write", "show", "list",
    "name", "need", "want", "define", "definition", "work", "works", "all",
    "any", "some", "many", "much", "more", "most", "current", "quiz",
}


def _get_chroma_client():
    global _chroma_client
    if _chroma_client is not None:
        return _chroma_client
    try:
        import chromadb

        _chroma_client = chromadb.PersistentClient(path=settings.CHROMA_DIR)
        return _chroma_client
    except Exception:
        return None


def is_rag_ready() -> bool:
    return _get_chroma_client() is not None


def _collection_name(book_id: str) -> str:
    safe = re.sub(r"[^a-zA-Z0-9_-]", "_", book_id)
    return f"book_{safe[:48]}"


def index_book_in_chroma(book_id: str, pages: List[Dict[str, Any]]) -> bool:
    """Chunk book pages, compute embeddings, and store in ChromaDB with cosine similarity."""
    client = _get_chroma_client()
    if client is None:
        return False

    chunks = chunk_pages(pages)
    if not chunks:
        return False

    texts = [c["text"] for c in chunks]
    embeddings = embed_texts(texts)

    col_name = _collection_name(book_id)
    try:
        client.delete_collection(name=col_name)
    except Exception:
        pass

    try:
        collection = client.get_or_create_collection(
            name=col_name,
            metadata={"hnsw:space": "cosine"},
        )
        if embeddings is not None:
            chroma_embeddings: List[Union[Sequence[float], Sequence[int]]] = [
                vec for vec in embeddings
            ]
            collection.add(
                ids=[c["chunk_id"] for c in chunks],
                documents=texts,
                embeddings=chroma_embeddings,
                metadatas=[
                    {"book_id": book_id, "page_number": c["page_number"]}
                    for c in chunks
                ],
            )
        else:
            collection.add(
                ids=[c["chunk_id"] for c in chunks],
                documents=texts,
                metadatas=[
                    {"book_id": book_id, "page_number": c["page_number"]}
                    for c in chunks
                ],
            )
        return True
    except Exception:
        return False


def delete_book_index(book_id: str) -> None:
    client = _get_chroma_client()
    if client is None:
        return
    try:
        client.delete_collection(name=_collection_name(book_id))
    except Exception:
        pass


def _extract_keywords(query: str) -> Set[str]:
    tokens = re.findall(r"[a-zA-Z0-9]{2,}", query.lower())
    return {t for t in tokens if t not in _QUERY_STOPWORDS}


def is_deictic_page_query(query: str) -> bool:
    lower = query.lower()
    markers = (
        "this chapter",
        "this page",
        "this paragraph",
        "this sentence",
        "this section",
        "this topic",
        "on this page",
        "above text",
        "summarize",
        "translate",
        "quiz me",
    )
    return any(m in lower for m in markers)


def _text_word_set(text: str) -> Set[str]:
    words = set(re.findall(r"[a-zA-Z0-9]{2,}", text.lower()))
    expanded = set(words)
    for w in words:
        if len(w) > 4 and w.endswith("s"):
            expanded.add(w[:-1])
        if len(w) > 6 and w.endswith(("ed", "ing")):
            expanded.add(re.sub(r"(ed|ing)$", "", w))
        if len(w) > 5 and w.endswith("es"):
            expanded.add(w[:-2])

    # Derive natural initialisms from capitalized multi-word terms (e.g. "Elastic Load Balancing" -> "elb")
    for cap_seq in re.findall(r"\b(?:[A-Z][a-z]+\s+){1,4}[A-Z][a-z]+\b", text):
        parts = cap_seq.split()
        if 2 <= len(parts) <= 5:
            expanded.add("".join(p[0].lower() for p in parts))
    return expanded


def _count_keyword_hits(keywords: Set[str], doc_words: Set[str]) -> int:
    hits = 0
    for kw in keywords:
        stem = re.sub(r"(ies|es|s|ed|ing)$", "", kw) if len(kw) > 5 else kw
        if kw in doc_words or (stem != kw and len(stem) >= 4 and any(dw.startswith(stem) for dw in doc_words)):
            hits += 1
    return hits


def _deduplicate_chunks(chunks: List[RetrievedChunk]) -> List[RetrievedChunk]:
    seen_fingerprints: Set[str] = set()
    unique: List[RetrievedChunk] = []
    for chunk in chunks:
        norm = re.sub(r"\s+", " ", chunk["text"]).strip().lower()
        if not norm:
            continue
        fingerprint = f"{chunk['pageNumber']}:{norm[:140]}"
        if fingerprint in seen_fingerprints:
            continue
        # Skip chunks nearly identical to an already selected chunk
        if any(norm[:120] in prev["text"].lower() for prev in unique):
            continue
        seen_fingerprints.add(fingerprint)
        unique.append(chunk)
    return unique


def retrieve_relevant_chunks(
    book_id: str,
    query: str,
    pages_fallback: List[Dict[str, Any]],
    top_k: int = 4,
    current_page: Optional[int] = None,
) -> List[RetrievedChunk]:
    """Retrieve genuinely relevant, book-isolated, deduplicated chunks with page numbers."""
    keywords = _extract_keywords(query)
    deictic = is_deictic_page_query(query)
    lower_q = query.lower()
    candidates: List[Tuple[float, RetrievedChunk]] = []

    # Scope deictic queries tightly to the active page (or next page for multi-page chapters)
    if deictic and current_page and pages_fallback:
        if "this chapter" in lower_q:
            target_pages = {current_page, current_page + 1}
        else:
            target_pages = {current_page}
        for p in pages_fallback:
            p_num = int(p.get("pageNumber", 1))
            if p_num in target_pages:
                text = str(p.get("text", "")).strip()
                if text and "no extractable text" not in text:
                    boost = 2.0 if p_num == current_page else 1.2
                    candidates.append((boost, {"pageNumber": p_num, "text": text[:1400]}))

    client = _get_chroma_client()
    query_vec = embed_query(query) if client is not None else None
    chroma_had_docs = False

    if client is not None and not deictic:
        try:
            collection = client.get_collection(name=_collection_name(book_id))
            col_count = collection.count()
            chroma_had_docs = col_count > 0
            n_results = min(max(top_k * 2, 6), max(1, col_count))
            if col_count > 0:
                query_kwargs: Dict[str, Any] = {
                    "n_results": n_results,
                    "include": ["documents", "metadatas", "distances"],
                    "where": {"book_id": book_id},
                }
                if query_vec is not None:
                    query_kwargs["query_embeddings"] = [query_vec]
                else:
                    query_kwargs["query_texts"] = [query]

                result = collection.query(**query_kwargs)
                # Backward-compatible retry within the book-specific collection if legacy index lacked book_id metadata
                if not ((result.get("documents") or [[]])[0]):
                    query_kwargs.pop("where", None)
                    result = collection.query(**query_kwargs)

                docs = (result.get("documents") or [[]])[0]
                metas = (result.get("metadatas") or [[]])[0]
                distances = (result.get("distances") or [[]])[0]
                space = (collection.metadata or {}).get("hnsw:space", "l2")

                for idx, (doc, meta) in enumerate(zip(docs, metas)):
                    meta_book = (meta or {}).get("book_id")
                    if meta_book is not None and meta_book != book_id:
                        continue
                    text = (doc or "").strip()
                    if not text:
                        continue
                    page_num = int(str((meta or {}).get("page_number", 1)))
                    dist = float(distances[idx]) if idx < len(distances) else 1.0

                    if space == "cosine":
                        sim = max(0.0, 1.0 - dist)
                    else:
                        sim = max(0.0, 1.0 - (dist / 2.0))

                    doc_words = _text_word_set(text)
                    kw_hits = _count_keyword_hits(keywords, doc_words)
                    kw_ratio = (kw_hits / len(keywords)) if keywords else 0.0

                    # Calibrated Level-1 gate:
                    # - Reject off-topic chunks (Azure Blob ~0.30, US President ~0.004)
                    # - Keep paraphrased semantic hits (sim >= 0.32) & keyword-supported hits (sim >= 0.22)
                    if keywords:
                        if kw_hits == 0 and sim < 0.32:
                            continue
                        if kw_ratio < 0.35 and sim < 0.32:
                            continue
                        if sim < 0.22:
                            continue
                    elif sim < 0.35:
                        continue

                    score = sim * 0.65 + kw_ratio * 0.85
                    candidates.append((score, {"pageNumber": page_num, "text": text}))
        except Exception:
            pass

    # Keyword fallback ONLY when Chroma has no indexed docs for this book
    if not candidates and pages_fallback and not chroma_had_docs:
        for p in pages_fallback:
            text = str(p.get("text", "")).strip()
            if not text or "no extractable text" in text:
                continue
            p_num = int(p.get("pageNumber", 1))
            doc_words = _text_word_set(text)
            kw_hits = _count_keyword_hits(keywords, doc_words)
            kw_ratio = (kw_hits / len(keywords)) if keywords else 0.0
            if keywords and (kw_ratio >= 0.45 or (len(keywords) == 1 and kw_hits == 1)):
                candidates.append((kw_ratio, {"pageNumber": p_num, "text": text[:1200]}))
            elif deictic and (not current_page or p_num == current_page):
                candidates.append((0.5, {"pageNumber": p_num, "text": text[:1200]}))

    candidates.sort(key=lambda item: item[0], reverse=True)
    if candidates and not deictic:
        top_score = candidates[0][0]
        min_keep = max(0.24, top_score * 0.62)
        candidates = [item for item in candidates if item[0] >= min_keep]

    ordered = [c for _, c in candidates]
    deduped = _deduplicate_chunks(ordered)
    return deduped[:top_k]

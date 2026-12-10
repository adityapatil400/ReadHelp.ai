import re
from pathlib import Path
from typing import Any, Dict, List
import pymupdf as fitz  # PyMuPDF


def extract_pdf_pages(pdf_path: Path) -> Dict[str, Any]:
    """Extract clean page-by-page text and metadata from a PDF using PyMuPDF."""
    doc = fitz.open(str(pdf_path))
    try:
        metadata = doc.metadata or {}
        title = (metadata.get("title") or "").strip()
        author = (metadata.get("author") or "").strip()

        pages: List[Dict[str, Any]] = []
        for idx, page in enumerate(doc):
            raw_text = page.get_text("text") or ""
            cleaned = re.sub(r"[ \t]+", " ", raw_text)
            cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
            if not cleaned:
                cleaned = f"[Page {idx + 1} contains scanned imagery or no extractable text.]"
            word_count = len([w for w in cleaned.split() if w])
            pages.append(
                {
                    "pageNumber": idx + 1,
                    "text": cleaned,
                    "wordCount": word_count,
                }
            )

        return {
            "title": title,
            "author": author,
            "total_pages": max(1, len(pages)),
            "pages": pages,
        }
    finally:
        doc.close()


def chunk_pages(
    pages: List[Dict[str, Any]], chunk_size: int = 1000, chunk_overlap: int = 180
) -> List[Dict[str, Any]]:
    """Split extracted pages into meaningful overlapping chunks while retaining page numbers."""
    try:
        from langchain_text_splitters import RecursiveCharacterTextSplitter

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
        )
    except Exception:
        splitter = None

    chunks: List[Dict[str, Any]] = []
    for page in pages:
        page_num = int(page["pageNumber"])
        text = str(page.get("text", "")).strip()
        if not text or text.startswith("[Page ") and "no extractable text" in text:
            continue
        if splitter is not None:
            pieces = splitter.split_text(text)
        else:
            pieces = [
                text[i : i + chunk_size]
                for i in range(0, max(1, len(text)), max(1, chunk_size - chunk_overlap))
            ]

        for idx, piece in enumerate(pieces):
            stripped = piece.strip()
            if not stripped:
                continue
            chunks.append(
                {
                    "chunk_id": f"p{page_num}_c{idx}",
                    "page_number": page_num,
                    "text": stripped,
                }
            )
    return chunks

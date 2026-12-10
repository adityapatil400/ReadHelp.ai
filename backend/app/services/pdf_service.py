import re
import uuid
from pathlib import Path
from typing import Optional
from fastapi import HTTPException, UploadFile
from app.config import settings
from app.services.text_extraction import extract_pdf_pages


def sanitize_filename(filename: str) -> str:
    stem = Path(filename or "book.pdf").stem
    safe = re.sub(r"[^a-zA-Z0-9._-]+", "_", stem).strip("_")
    return safe or "book"


async def validate_and_save_pdf(file: UploadFile) -> tuple[Path, int]:
    filename = file.filename or ""
    if not filename.lower().endswith(".pdf") and file.content_type not in (
        "application/pdf",
        "application/x-pdf",
    ):
        raise HTTPException(status_code=400, detail="Only PDF files (.pdf) are allowed.")

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds {settings.MAX_UPLOAD_SIZE_MB} MB upload limit.",
        )
    if not content[:8].lstrip().startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    unique_name = f"{uuid.uuid4().hex}_{sanitize_filename(filename)}.pdf"
    dest_path = Path(settings.UPLOAD_DIR) / unique_name
    dest_path.write_bytes(content)
    return dest_path, len(content)


def process_saved_pdf(
    pdf_path: Path,
    original_filename: str,
    title_override: Optional[str] = None,
    author_override: Optional[str] = None,
):
    try:
        extracted = extract_pdf_pages(pdf_path)
    except Exception as exc:
        raise HTTPException(
            status_code=400, detail=f"Could not parse PDF with PyMuPDF: {exc}"
        ) from exc

    fallback_title = (
        Path(original_filename).stem.replace("_", " ").replace("-", " ").strip()
        or "Untitled Book"
    )
    title = (title_override or extracted["title"] or fallback_title).strip()
    author = (author_override or extracted["author"] or "Unknown Author").strip()

    return {
        "title": title,
        "author": author,
        "total_pages": extracted["total_pages"],
        "pages": extracted["pages"],
    }

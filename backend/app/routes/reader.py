import datetime as dt
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Book, LearningActivityLog, utc_now
from app.routes.books import serialize_book
from app.schemas.dto import BookOut, ProgressUpdateIn

router = APIRouter(prefix="/reader", tags=["reader"])


def get_or_create_today_log(db: Session) -> LearningActivityLog:
    today = dt.date.today().isoformat()
    log = (
        db.query(LearningActivityLog)
        .filter(LearningActivityLog.activity_date == today)
        .first()
    )
    if not log:
        log = LearningActivityLog(activity_date=today)
        db.add(log)
        db.flush()
    return log


@router.patch("/{book_id}/progress", response_model=BookOut)
def update_reading_progress(
    book_id: str,
    payload: ProgressUpdateIn,
    db: Session = Depends(get_db),
):
    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise HTTPException(status_code=404, detail="Book not found.")

    clamped = max(1, min(book.total_pages, payload.current_page))
    page_delta = max(0, clamped - book.current_page)

    book.current_page = clamped
    book.progress_percent = round((clamped / max(1, book.total_pages)) * 100)
    if clamped >= book.total_pages:
        book.completed = True
    if payload.bookmarks is not None:
        book.bookmarks_json = json.dumps(sorted(set(payload.bookmarks)))
    book.last_opened_at = utc_now()

    if (
        payload.reading_seconds_delta > 0
        or payload.listening_seconds_delta > 0
        or page_delta > 0
    ):
        log = get_or_create_today_log(db)
        log.reading_seconds += payload.reading_seconds_delta
        log.listening_seconds += payload.listening_seconds_delta
        log.pages_completed += page_delta

    db.commit()
    db.refresh(book)
    return serialize_book(book)

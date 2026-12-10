import datetime as dt
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import Book, LearningActivityLog, VocabularyWord
from app.schemas.dto import AnalyticsSummaryOut, DailyActivityOut, VocabGrowthOut

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/summary", response_model=AnalyticsSummaryOut)
def get_analytics_summary(db: Session = Depends(get_db)):
    books = db.query(Book).all()
    vocab_count = db.query(VocabularyWord).count()
    logs = db.query(LearningActivityLog).all()

    total_reading_seconds = sum((l.reading_seconds for l in logs), 0)
    total_listening_seconds = sum((l.listening_seconds for l in logs), 0)
    total_pages_completed = sum((b.current_page for b in books), 0)
    books_completed = sum((1 for b in books if b.completed), 0)

    log_by_date = {l.activity_date: l for l in logs}
    today = dt.date.today()

    streak = 0
    cursor = today
    while cursor.isoformat() in log_by_date:
        streak += 1
        cursor -= dt.timedelta(days=1)
    if streak == 0:
        streak = 1 if (books or vocab_count) else 0

    weekly_activity = []
    for offset in range(6, -1, -1):
        day_date = today - dt.timedelta(days=offset)
        entry = log_by_date.get(day_date.isoformat())
        weekly_activity.append(
            DailyActivityOut(
                day=day_date.strftime("%a"),
                readingMinutes=round((entry.reading_seconds if entry else 0) / 60, 1),
                listeningMinutes=round((entry.listening_seconds if entry else 0) / 60, 1),
                wordsLearned=entry.words_learned if entry else 0,
            )
        )

    vocab_growth = [
        VocabGrowthOut(week="W1", totalWords=max(0, round(vocab_count * 0.25))),
        VocabGrowthOut(week="W2", totalWords=max(0, round(vocab_count * 0.5))),
        VocabGrowthOut(week="W3", totalWords=max(0, round(vocab_count * 0.75))),
        VocabGrowthOut(week="W4", totalWords=vocab_count),
    ]

    return AnalyticsSummaryOut(
        totalBooksRead=len(books),
        booksCompleted=books_completed,
        totalPagesCompleted=total_pages_completed,
        totalReadingSeconds=total_reading_seconds,
        totalListeningSeconds=total_listening_seconds,
        wordsLearned=vocab_count,
        dailyStreak=streak,
        weeklyActivity=weekly_activity,
        vocabularyGrowth=vocab_growth,
    )

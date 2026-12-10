import datetime as dt
import uuid
from typing import List, Optional
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database.session import Base


def gen_id() -> str:
    return str(uuid.uuid4())


def utc_now() -> dt.datetime:
    return dt.datetime.now(dt.timezone.utc)


def to_utc_iso(value: dt.datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    else:
        value = value.astimezone(dt.timezone.utc)
    return value.isoformat().replace("+00:00", "Z")


class Book(Base):
    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=gen_id)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    author: Mapped[str] = mapped_column(
        String(255), default="Unknown Author", nullable=False
    )
    cover_color: Mapped[str] = mapped_column(
        String(64), default="from-indigo-500 to-purple-600", nullable=False
    )
    cover_thumbnail: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_pages: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    current_page: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    progress_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    bookmarks_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    pages_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    rag_indexed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    last_opened_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    chat_messages: Mapped[List["ChatMessage"]] = relationship(
        "ChatMessage", back_populates="book", cascade="all, delete-orphan"
    )


class VocabularyWord(Base):
    __tablename__ = "vocabulary_words"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=gen_id)
    word: Mapped[str] = mapped_column(String(120), nullable=False)
    phonetic: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    part_of_speech: Mapped[str] = mapped_column(
        String(64), default="vocabulary", nullable=False
    )
    english_meaning: Mapped[str] = mapped_column(Text, nullable=False)
    native_language: Mapped[str] = mapped_column(String(32), nullable=False)
    native_translation: Mapped[str] = mapped_column(Text, nullable=False)
    example_sentence: Mapped[str] = mapped_column(Text, default="", nullable=False)
    synonyms_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    book_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    book_title: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    page_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    mastered: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=gen_id)
    book_id: Mapped[str] = mapped_column(
        String(64), ForeignKey("books.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(24), nullable=False)  # user | assistant
    content: Mapped[str] = mapped_column(Text, nullable=False)
    citations_json: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    grounding: Mapped[str] = mapped_column(String(32), default="book", nullable=False)
    created_at: Mapped[dt.datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    book: Mapped["Book"] = relationship("Book", back_populates="chat_messages")


class LearningActivityLog(Base):
    __tablename__ = "learning_activity_logs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=gen_id)
    activity_date: Mapped[str] = mapped_column(
        String(16), unique=True, index=True, nullable=False
    )  # YYYY-MM-DD
    reading_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    listening_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    pages_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    words_learned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

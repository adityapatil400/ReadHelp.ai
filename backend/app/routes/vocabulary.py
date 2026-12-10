import json
from typing import List, cast
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.entities import VocabularyWord, to_utc_iso
from app.routes.reader import get_or_create_today_log
from app.schemas.dto import NativeLanguage, VocabularyCreateIn, VocabularyOut, VocabularyPatchIn

router = APIRouter(prefix="/vocabulary", tags=["vocabulary"])


def serialize_word(w: VocabularyWord) -> VocabularyOut:
    return VocabularyOut(
        id=w.id,
        word=w.word,
        phonetic=w.phonetic,
        partOfSpeech=w.part_of_speech,
        englishMeaning=w.english_meaning,
        nativeLanguage=cast(NativeLanguage, w.native_language),
        nativeTranslation=w.native_translation,
        exampleSentence=w.example_sentence,
        synonyms=json.loads(w.synonyms_json or "[]"),
        bookId=w.book_id,
        bookTitle=w.book_title,
        pageNumber=w.page_number,
        mastered=w.mastered,
        createdAt=to_utc_iso(w.created_at),
    )


@router.get("", response_model=List[VocabularyOut])
def list_vocabulary(db: Session = Depends(get_db)):
    rows = db.query(VocabularyWord).order_by(VocabularyWord.created_at.desc()).all()
    return [serialize_word(r) for r in rows]


@router.post("", response_model=VocabularyOut, status_code=status.HTTP_201_CREATED)
def save_vocabulary_word(
    payload: VocabularyCreateIn,
    db: Session = Depends(get_db),
):
    existing = (
        db.query(VocabularyWord)
        .filter(
            VocabularyWord.word == payload.word,
            VocabularyWord.native_language == payload.native_language,
        )
        .first()
    )
    if existing:
        return serialize_word(existing)

    word = VocabularyWord(
        word=payload.word,
        phonetic=payload.phonetic,
        part_of_speech=payload.part_of_speech,
        english_meaning=payload.english_meaning,
        native_language=payload.native_language,
        native_translation=payload.native_translation,
        example_sentence=payload.example_sentence,
        synonyms_json=json.dumps(payload.synonyms),
        book_id=payload.book_id,
        book_title=payload.book_title,
        page_number=payload.page_number,
    )
    db.add(word)

    log = get_or_create_today_log(db)
    log.words_learned += 1

    db.commit()
    db.refresh(word)
    return serialize_word(word)


@router.patch("/{word_id}", response_model=VocabularyOut)
def update_vocabulary_word(
    word_id: str,
    payload: VocabularyPatchIn,
    db: Session = Depends(get_db),
):
    word = db.query(VocabularyWord).filter(VocabularyWord.id == word_id).first()
    if not word:
        raise HTTPException(status_code=404, detail="Vocabulary word not found.")
    word.mastered = payload.mastered
    db.commit()
    db.refresh(word)
    return serialize_word(word)


@router.delete("/{word_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vocabulary_word(word_id: str, db: Session = Depends(get_db)):
    word = db.query(VocabularyWord).filter(VocabularyWord.id == word_id).first()
    if not word:
        raise HTTPException(status_code=404, detail="Vocabulary word not found.")
    db.delete(word)
    db.commit()
    return None

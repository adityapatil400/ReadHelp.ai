from fastapi import APIRouter
from app.schemas.dto import (
    DictionaryEntryOut,
    DictionaryExplainIn,
    DictionaryExplainOut,
    DictionaryLookupIn,
)
from app.services.translation_service import explain_word_with_groq, lookup_word_entry

router = APIRouter(prefix="/dictionary", tags=["dictionary"])


@router.post("/explain", response_model=DictionaryExplainOut)
def explain_word(payload: DictionaryExplainIn):
    return explain_word_with_groq(
        word=payload.word,
        target_language=payload.target_language,
        sentence=payload.sentence,
        paragraph=payload.paragraph,
    )


@router.post("/lookup", response_model=DictionaryEntryOut)
def lookup_word(payload: DictionaryLookupIn):
    return lookup_word_entry(
        word=payload.word,
        native_language=payload.native_language,
        context_sentence=payload.context_sentence,
        paragraph=payload.paragraph,
    )

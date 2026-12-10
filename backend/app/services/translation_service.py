import hashlib
import json
import re
import time
from collections import OrderedDict
from typing import List, Literal, Optional, Tuple
from fastapi import HTTPException
from pydantic import BaseModel, Field, ValidationError
from app.config import settings
from app.schemas.dto import (
    DictionaryEntryOut,
    DictionaryExplainOut,
    NativeLanguage,
)
from app.services.groq_service import get_groq_client

DICTIONARY_SYSTEM_PROMPT = """You are ReadHelp.ai's expert English-learning AI lexicographer and bilingual translator (English, Marathi, Hindi).

Your job is to explain an English word or short phrase selected from a book, strictly grounded in its surrounding sentence and paragraph.

Rules you MUST follow:
1. Context comes first: Analyze the sentence and paragraph before defining the word. If the word has multiple meanings (e.g., "cloud", "bank", "resilient", "Amazon"), explain the EXACT meaning used in that sentence/paragraph.
2. Proper nouns, brands, organizations, and technical terms:
   - If the selected word is a brand, company, person, place, abbreviation, or technical term (e.g., "Amazon" in "Amazon Web Services (AWS) is a cloud computing platform"), identify it accurately as a proper noun / brand / technical term (`is_proper_noun_or_technical: true`).
   - Do NOT give an unrelated ordinary dictionary definition (like a rainforest or river when referring to Amazon the tech company).
   - Do NOT invent artificial synonyms or antonyms for proper nouns or brands—return `synonyms: []` and `antonyms: []`.
   - Explain technical terms clearly in simple English, natural Marathi, and natural Hindi.
3. Simple English for learners: Provide both a clear standard `english_meaning` and a beginner-friendly `simple_explanation` (easy everyday English).
4. Accurate bilingual translations:
   - `marathi_meaning`: Natural, accurate Marathi (Devanagari script) meaning + brief contextual clarification if helpful. Never return English placeholders or demo text.
   - `hindi_meaning`: Natural, accurate Hindi (Devanagari script) meaning + brief contextual clarification if helpful.
5. Pronunciation: Provide IPA pronunciation in slashes (e.g., "/rɪˈmɑːrkəbəl/").
6. Synonyms & Antonyms: Provide 2–4 genuinely relevant synonyms and 1–3 relevant antonyms when applicable. If none apply (such as proper nouns, technical names, or function words), return empty arrays `[]`.
7. Difficulty: Classify as exactly one of `"Beginner"`, `"Intermediate"`, or `"Advanced"`.
8. Output ONLY valid JSON matching the requested schema—no markdown fences, no commentary."""


class _GroqDictionaryPayload(BaseModel):
    word: str = ""
    pronunciation: str = ""
    part_of_speech: str = "vocabulary"
    english_meaning: str
    simple_explanation: str
    marathi_meaning: str
    hindi_meaning: str
    example_sentence: str = ""
    synonyms: List[str] = Field(default_factory=list)
    antonyms: List[str] = Field(default_factory=list)
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Intermediate"
    contextual_meaning: str
    is_proper_noun_or_technical: bool = False


_CACHE_MAX_SIZE = 512
_CACHE_TTL_SECONDS = 60 * 60 * 24  # 24 hours
_explanation_cache: OrderedDict[str, Tuple[float, DictionaryExplainOut]] = OrderedDict()


def _normalize_selected_term(raw: str) -> str:
    cleaned = re.sub(r"^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$", "", raw.strip())
    return cleaned or raw.strip()


def _cache_key(
    term: str,
    sentence: Optional[str],
    paragraph: Optional[str],
    target_language: NativeLanguage,
) -> str:
    ctx_hash = hashlib.sha256(
        f"{(sentence or '').strip()}|{(paragraph or '').strip()}".encode("utf-8")
    ).hexdigest()[:16]
    return f"{term.lower()}|{target_language}|{ctx_hash}"


def _get_cached(key: str) -> Optional[DictionaryExplainOut]:
    item = _explanation_cache.get(key)
    if not item:
        return None
    ts, value = item
    if time.time() - ts > _CACHE_TTL_SECONDS:
        _explanation_cache.pop(key, None)
        return None
    _explanation_cache.move_to_end(key)
    return value.model_copy(update={"cached": True})


def _set_cached(key: str, value: DictionaryExplainOut) -> None:
    _explanation_cache[key] = (time.time(), value)
    _explanation_cache.move_to_end(key)
    while len(_explanation_cache) > _CACHE_MAX_SIZE:
        _explanation_cache.popitem(last=False)


def _select_native_meaning(
    payload: _GroqDictionaryPayload, target_language: NativeLanguage
) -> str:
    if target_language == "Marathi":
        return payload.marathi_meaning
    if target_language == "Hindi":
        return payload.hindi_meaning
    return payload.simple_explanation or payload.english_meaning


def explain_word_with_groq(
    word: str,
    target_language: NativeLanguage = "Marathi",
    sentence: Optional[str] = None,
    paragraph: Optional[str] = None,
) -> DictionaryExplainOut:
    cleaned = _normalize_selected_term(word)
    if not cleaned:
        raise HTTPException(status_code=400, detail="Please select a valid word to explain.")

    key = _cache_key(cleaned, sentence, paragraph, target_language)
    cached = _get_cached(key)
    if cached is not None:
        return cached

    try:
        client = get_groq_client(raise_if_missing=True)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail=(
                "Groq API key is not configured on the backend. "
                "Add GROQ_API_KEY to backend/.env and restart the backend server."
            ),
        ) from exc

    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Groq client could not be initialized. Check GROQ_API_KEY in backend/.env.",
        )

    user_prompt = (
        f'Selected word/phrase: "{cleaned}"\n'
        f"Preferred native language: {target_language}\n"
        f'Sentence from book: "{(sentence or "").strip() or "Not provided"}"\n'
        f'Paragraph from book: "{(paragraph or "").strip() or "Not provided"}"\n\n'
        "Return a single JSON object with these exact keys:\n"
        '{\n'
        '  "word": string,\n'
        '  "pronunciation": string (IPA, e.g. "/rɪˈmɑːrkəbəl/"),\n'
        '  "part_of_speech": string,\n'
        '  "english_meaning": string,\n'
        '  "simple_explanation": string,\n'
        '  "marathi_meaning": string (Devanagari Marathi translation),\n'
        '  "hindi_meaning": string (Devanagari Hindi translation),\n'
        '  "example_sentence": string,\n'
        '  "synonyms": string[],\n'
        '  "antonyms": string[],\n'
        '  "difficulty": "Beginner" | "Intermediate" | "Advanced",\n'
        '  "contextual_meaning": string (how this word is used specifically in the given sentence/paragraph),\n'
        '  "is_proper_noun_or_technical": boolean\n'
        '}'
    )

    candidate_models: List[str] = []
    for m in [
        settings.GROQ_MODEL,
        "openai/gpt-oss-20b",
        "qwen/qwen3.8-27b",
        "llama-3.3-70b-versatile",
    ]:
        if m and m not in candidate_models:
            candidate_models.append(m)

    resp = None
    last_exc: Optional[Exception] = None
    for model_name in candidate_models:
        try:
            resp = client.with_options(timeout=settings.GROQ_TIMEOUT_SECONDS).chat.completions.create(
                model=model_name,
                messages=[
                    {"role": "system", "content": DICTIONARY_SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.15,
                max_tokens=1400,
                response_format={"type": "json_object"},
            )
            break
        except Exception as exc:
            last_exc = exc
            if "model_not_found" in str(exc).lower():
                continue
            break

    if resp is None and last_exc is not None:
        err_text = str(last_exc)
        lower = err_text.lower()
        if "rate" in lower or "429" in lower:
            raise HTTPException(
                status_code=429,
                detail="Groq API rate limit reached. Please wait a moment and click Retry.",
            ) from last_exc
        if "timeout" in lower or "timed out" in lower:
            raise HTTPException(
                status_code=504,
                detail="Groq dictionary request timed out. Please retry.",
            ) from last_exc
        if "connection" in lower or "connect" in lower or "dns" in lower or "network" in lower:
            raise HTTPException(
                status_code=503,
                detail="Network connection to Groq API failed. Please check your internet connection and retry.",
            ) from last_exc
        if "401" in lower or "403" in lower or "invalid_api_key" in lower or "authentication" in lower:
            raise HTTPException(
                status_code=502,
                detail="Groq API key is invalid or unauthorized. Please verify GROQ_API_KEY in backend/.env.",
            ) from last_exc
        raise HTTPException(
            status_code=502,
            detail=f"Groq dictionary request failed: {err_text}",
        ) from last_exc

    raw_content = ((resp.choices[0].message.content if resp and resp.choices else None) or "").strip()
    if raw_content.startswith("```"):
        raw_content = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw_content, flags=re.DOTALL).strip()
    try:
        parsed_raw = json.loads(raw_content)
        validated = _GroqDictionaryPayload.model_validate(parsed_raw)
    except (json.JSONDecodeError, ValidationError) as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Groq returned an invalid dictionary payload: {exc}",
        ) from exc

    display_word = validated.word.strip() or cleaned
    if validated.is_proper_noun_or_technical:
        synonyms: List[str] = []
        antonyms: List[str] = []
    else:
        synonyms = [s.strip() for s in validated.synonyms if s.strip()][:4]
        antonyms = [a.strip() for a in validated.antonyms if a.strip()][:3]

    result = DictionaryExplainOut(
        word=display_word,
        pronunciation=validated.pronunciation.strip() or f"/{cleaned.lower()}/",
        part_of_speech=validated.part_of_speech.strip() or "vocabulary",
        english_meaning=validated.english_meaning.strip(),
        simple_explanation=validated.simple_explanation.strip(),
        marathi_meaning=validated.marathi_meaning.strip(),
        hindi_meaning=validated.hindi_meaning.strip(),
        native_meaning=_select_native_meaning(validated, target_language).strip(),
        target_language=target_language,
        example_sentence=validated.example_sentence.strip()
        or (sentence or "").strip()
        or f'Consider how "{display_word}" is used in this context.',
        synonyms=synonyms,
        antonyms=antonyms,
        difficulty=validated.difficulty,
        contextual_meaning=validated.contextual_meaning.strip(),
        is_proper_noun_or_technical=validated.is_proper_noun_or_technical,
        cached=False,
    )

    _set_cached(key, result)
    return result


def lookup_word_entry(
    word: str,
    native_language: NativeLanguage,
    context_sentence: Optional[str] = None,
    paragraph: Optional[str] = None,
) -> DictionaryEntryOut:
    explained = explain_word_with_groq(
        word=word,
        target_language=native_language,
        sentence=context_sentence,
        paragraph=paragraph,
    )
    return DictionaryEntryOut(
        word=explained.word,
        phonetic=explained.pronunciation,
        partOfSpeech=explained.part_of_speech,
        englishMeaning=explained.english_meaning,
        simpleExplanation=explained.simple_explanation,
        marathiMeaning=explained.marathi_meaning,
        hindiMeaning=explained.hindi_meaning,
        nativeLanguage=explained.target_language,
        nativeTranslation=explained.native_meaning,
        exampleSentence=explained.example_sentence,
        synonyms=explained.synonyms,
        antonyms=explained.antonyms,
        difficultyLevel=explained.difficulty,
        contextualMeaning=explained.contextual_meaning,
        isProperNounOrTechnical=explained.is_proper_noun_or_technical,
        cached=explained.cached,
        source="groq",
    )

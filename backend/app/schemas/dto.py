from typing import List, Literal, Optional, TypedDict
from pydantic import BaseModel, Field

NativeLanguage = Literal["Marathi", "Hindi", "English"]


class RetrievedChunk(TypedDict):
    pageNumber: int
    text: str


class BookPageOut(BaseModel):
    pageNumber: int
    text: str
    wordCount: int


class BookOut(BaseModel):
    id: str
    title: str
    author: str
    coverColor: str
    coverThumbnail: Optional[str] = None
    totalPages: int
    currentPage: int
    progressPercent: int
    lastOpenedAt: str
    createdAt: str
    fileSizeBytes: int
    bookmarks: List[int]
    pages: List[BookPageOut]
    ragIndexed: bool
    completed: bool


class BookRenameIn(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    author: Optional[str] = Field(None, max_length=255)


class ProgressUpdateIn(BaseModel):
    current_page: int = Field(..., ge=1)
    bookmarks: Optional[List[int]] = None
    reading_seconds_delta: int = Field(0, ge=0, le=3600)
    listening_seconds_delta: int = Field(0, ge=0, le=3600)


class DictionaryLookupIn(BaseModel):
    word: str = Field(..., min_length=1, max_length=120)
    native_language: NativeLanguage = "Marathi"
    context_sentence: Optional[str] = None
    paragraph: Optional[str] = None
    book_id: Optional[str] = None


class DictionaryExplainIn(BaseModel):
    word: str = Field(..., min_length=1, max_length=120)
    sentence: Optional[str] = None
    paragraph: Optional[str] = None
    page_number: Optional[int] = None
    target_language: NativeLanguage = "Marathi"
    book_id: Optional[str] = None


class DictionaryExplainOut(BaseModel):
    word: str
    pronunciation: str
    part_of_speech: str
    english_meaning: str
    simple_explanation: str
    marathi_meaning: str
    hindi_meaning: str
    native_meaning: str
    target_language: NativeLanguage
    example_sentence: str
    synonyms: List[str]
    antonyms: List[str]
    difficulty: Literal["Beginner", "Intermediate", "Advanced"]
    contextual_meaning: str
    is_proper_noun_or_technical: bool = False
    cached: bool = False


class DictionaryEntryOut(BaseModel):
    word: str
    phonetic: str
    partOfSpeech: str
    englishMeaning: str
    simpleExplanation: str = ""
    marathiMeaning: str = ""
    hindiMeaning: str = ""
    nativeLanguage: NativeLanguage
    nativeTranslation: str
    exampleSentence: str
    synonyms: List[str]
    antonyms: List[str] = []
    difficultyLevel: Literal["Beginner", "Intermediate", "Advanced"]
    contextualMeaning: str = ""
    isProperNounOrTechnical: bool = False
    cached: bool = False
    source: Literal["groq"] = "groq"


class VocabularyCreateIn(BaseModel):
    word: str
    phonetic: str = ""
    part_of_speech: str = "vocabulary"
    english_meaning: str
    native_language: NativeLanguage
    native_translation: str
    example_sentence: str = ""
    synonyms: List[str] = []
    book_id: str = ""
    book_title: str = ""
    page_number: int = 1


class VocabularyPatchIn(BaseModel):
    mastered: bool


class VocabularyOut(BaseModel):
    id: str
    word: str
    phonetic: str
    partOfSpeech: str
    englishMeaning: str
    nativeLanguage: NativeLanguage
    nativeTranslation: str
    exampleSentence: str
    synonyms: List[str]
    bookId: str
    bookTitle: str
    pageNumber: int
    mastered: bool
    createdAt: str


class ChatRequestIn(BaseModel):
    book_id: str
    message: str = Field(..., min_length=1, max_length=4000)
    native_language: NativeLanguage = "Marathi"
    current_page: Optional[int] = None
    selected_text: Optional[str] = None


class ChatCitationOut(BaseModel):
    pageNumber: int
    excerpt: str


class ChatMessageOut(BaseModel):
    id: str
    role: Literal["user", "assistant"]
    content: str
    createdAt: str
    citations: List[ChatCitationOut] = []
    grounding: str = "book"


class DailyActivityOut(BaseModel):
    day: str
    readingMinutes: float
    listeningMinutes: float
    wordsLearned: int


class VocabGrowthOut(BaseModel):
    week: str
    totalWords: int


class AnalyticsSummaryOut(BaseModel):
    totalBooksRead: int
    booksCompleted: int
    totalPagesCompleted: int
    totalReadingSeconds: int
    totalListeningSeconds: int
    wordsLearned: int
    dailyStreak: int
    weeklyActivity: List[DailyActivityOut]
    vocabularyGrowth: List[VocabGrowthOut]

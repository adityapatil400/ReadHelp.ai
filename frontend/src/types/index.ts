export type NativeLanguage = 'Marathi' | 'Hindi' | 'English'

export type ReadingTheme = 'light' | 'sepia' | 'dark' | 'slate'

export type HighlightMode = 'hover' | 'difficult' | 'off'

export type DifficultyThreshold = 'B1' | 'B2' | 'C1'

export interface RecentLookupItem {
  word: string
  partOfSpeech: string
  phonetic: string
  shortMeaning: string
  marathiMeaning?: string
  hindiMeaning?: string
  pageNumber: number
  timestamp: string
}

export interface BookPage {
  pageNumber: number
  text: string
  wordCount: number
}

export interface Book {
  id: string
  title: string
  author: string
  coverColor: string
  coverThumbnail?: string
  totalPages: number
  currentPage: number
  progressPercent: number
  lastOpenedAt: string
  createdAt: string
  fileSizeBytes: number
  bookmarks: number[]
  pages: BookPage[]
  ragIndexed: boolean
  isSample?: boolean
  completed?: boolean
}

export interface DictionaryEntry {
  word: string
  phonetic: string
  partOfSpeech: string
  englishMeaning: string
  simpleExplanation: string
  marathiMeaning: string
  hindiMeaning: string
  nativeLanguage: NativeLanguage
  nativeTranslation: string
  exampleSentence: string
  synonyms: string[]
  antonyms: string[]
  difficultyLevel: 'Beginner' | 'Intermediate' | 'Advanced'
  contextualMeaning: string
  isProperNounOrTechnical?: boolean
  cached?: boolean
  source: 'groq'
}

export interface VocabularyWord {
  id: string
  word: string
  phonetic: string
  partOfSpeech: string
  englishMeaning: string
  nativeLanguage: NativeLanguage
  nativeTranslation: string
  exampleSentence: string
  synonyms: string[]
  bookId: string
  bookTitle: string
  pageNumber: number
  mastered: boolean
  createdAt: string
}

export interface ChatCitation {
  pageNumber: number
  excerpt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  citations?: ChatCitation[]
  grounding?: 'book' | 'partial' | 'not_found' | 'general' | 'mixed' | 'demo'
  isStreaming?: boolean
}

export interface ReaderSettings {
  fontSize: number
  lineSpacing: number
  theme: ReadingTheme
  highlightDifficultWords: boolean
  highlightMode: HighlightMode
  difficultyThreshold: DifficultyThreshold
  serifReadingUi: boolean
  readingSpeedWpm: number
  nativeLanguage: NativeLanguage
  hoverDictionary: boolean
  dailyGoalMinutes: number
  allowOfflineBookCache: boolean
  ttsVoiceUri?: string
}

export interface DailyActivityPoint {
  day: string
  readingMinutes: number
  listeningMinutes: number
  wordsLearned: number
}

export interface AnalyticsSummary {
  totalBooksRead: number
  booksCompleted: number
  totalPagesCompleted: number
  totalReadingSeconds: number
  totalListeningSeconds: number
  wordsLearned: number
  dailyStreak: number
  weeklyActivity: DailyActivityPoint[]
  vocabularyGrowth: { week: string; totalWords: number }[]
}

export interface BackendStatus {
  online: boolean
  groqConfigured: boolean
  ragReady: boolean
  databaseMode: string
  modeLabel: 'Live AI (Groq + RAG)' | 'Backend Connected (Demo AI)' | 'Offline Demo Mode'
}

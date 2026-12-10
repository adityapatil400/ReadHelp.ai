import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  AnalyticsSummary,
  BackendStatus,
  Book,
  ChatMessage,
  DictionaryEntry,
  ReaderSettings,
  RecentLookupItem,
  VocabularyWord,
} from '@/types'
import { api } from '@/services/api'
import { extractPdfLocally } from '@/lib/pdfLocal'
import { SAMPLE_BOOK } from '@/lib/sampleData'
import {
  clearAllOfflineBooks,
  clearPendingProgressQueue,
  deleteLocalBook,
  getLocalBooks,
  getPendingProgressQueue,
  queueProgressSync,
  saveBookLocally,
  saveBooksLocally,
  savePdfFileLocally,
} from '@/lib/offlineCache'

const STORAGE_KEYS = {
  VOCAB: 'readhelp_vocab_v1',
  SETTINGS: 'readhelp_settings_v1',
  ANALYTICS: 'readhelp_analytics_v1',
  CHATS: 'readhelp_chats_v1',
  ACTIVE_BOOK: 'readhelp_active_book_v1',
  RECENT_LOOKUPS: 'readhelp_recent_lookups_v1',
}

const DEFAULT_SETTINGS: ReaderSettings = {
  fontSize: 18,
  lineSpacing: 1.75,
  theme: 'light',
  highlightDifficultWords: true,
  highlightMode: 'difficult',
  difficultyThreshold: 'B2',
  serifReadingUi: false,
  readingSpeedWpm: 180,
  nativeLanguage: 'Marathi',
  hoverDictionary: false,
  dailyGoalMinutes: 20,
  allowOfflineBookCache: true,
}

const DEFAULT_ANALYTICS: AnalyticsSummary = {
  totalBooksRead: 0,
  booksCompleted: 0,
  totalPagesCompleted: 0,
  totalReadingSeconds: 0,
  totalListeningSeconds: 0,
  wordsLearned: 0,
  dailyStreak: 1,
  weeklyActivity: [
    { day: 'Mon', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Tue', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Wed', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Thu', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Fri', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Sat', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
    { day: 'Sun', readingMinutes: 0, listeningMinutes: 0, wordsLearned: 0 },
  ],
  vocabularyGrowth: [
    { week: 'W1', totalWords: 0 },
    { week: 'W2', totalWords: 0 },
    { week: 'W3', totalWords: 0 },
    { week: 'W4', totalWords: 0 },
  ],
}

const COVER_PALETTES = [
  'from-indigo-500 to-purple-600',
  'from-violet-500 to-fuchsia-600',
  'from-blue-500 to-indigo-600',
  'from-emerald-500 to-teal-600',
  'from-amber-500 to-orange-600',
]

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback
  } catch {
    return fallback
  }
}

function loadArrayJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

interface AppContextValue {
  isOnline: boolean
  backendStatus: BackendStatus
  books: Book[]
  activeBook: Book | null
  vocabulary: VocabularyWord[]
  settings: ReaderSettings
  analytics: AnalyticsSummary
  globalSearch: string
  setGlobalSearch: (q: string) => void
  focusMode: boolean
  setFocusMode: (value: boolean | ((prev: boolean) => boolean)) => void
  recentLookups: RecentLookupItem[]
  setActiveBookId: (id: string) => void
  clearOfflineBookCache: () => Promise<void>
  updateSettings: (patch: Partial<ReaderSettings>) => void
  uploadPdfBook: (file: File, onProgress?: (pct: number) => void) => Promise<Book>
  loadSampleBook: () => Promise<Book>
  renameBook: (bookId: string, title: string, author?: string) => Promise<void>
  deleteBook: (bookId: string) => Promise<void>
  updateBookProgress: (
    bookId: string,
    currentPage: number,
    options?: { bookmarks?: number[]; readingSecondsDelta?: number; listeningSecondsDelta?: number }
  ) => Promise<void>
  toggleBookmark: (bookId: string, pageNumber: number) => Promise<void>
  lookupWord: (
    word: string,
    contextSentence?: string,
    paragraph?: string,
    bookId?: string,
    pageNumber?: number
  ) => Promise<DictionaryEntry>
  saveWord: (entry: DictionaryEntry, bookId: string, bookTitle: string, pageNumber: number) => Promise<VocabularyWord>
  deleteWord: (wordId: string) => Promise<void>
  toggleWordMastered: (wordId: string) => Promise<void>
  getChatHistory: (bookId: string) => Promise<ChatMessage[]>
  saveLocalChatHistory: (bookId: string, messages: ChatMessage[]) => void
  clearChatHistory: (bookId: string) => Promise<void>
  refreshBackendStatus: () => Promise<void>
}

const AppContext = createContext<AppContextValue | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<Book[]>([])
  const [activeBookId, setActiveBookIdState] = useState<string>(() =>
    localStorage.getItem(STORAGE_KEYS.ACTIVE_BOOK) || ''
  )
  const [vocabulary, setVocabulary] = useState<VocabularyWord[]>(() =>
    loadArrayJson<VocabularyWord[]>(STORAGE_KEYS.VOCAB, [])
  )
  const [settings, setSettings] = useState<ReaderSettings>(() =>
    loadJson<ReaderSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS)
  )
  const [analytics, setAnalytics] = useState<AnalyticsSummary>(() =>
    loadJson<AnalyticsSummary>(STORAGE_KEYS.ANALYTICS, DEFAULT_ANALYTICS)
  )
  const [globalSearch, setGlobalSearch] = useState('')
  const [focusMode, setFocusMode] = useState(false)
  const [recentLookups, setRecentLookups] = useState<RecentLookupItem[]>(() =>
    loadArrayJson<RecentLookupItem[]>(STORAGE_KEYS.RECENT_LOOKUPS, [])
  )
  const dictionaryCacheRef = useRef<Map<string, DictionaryEntry>>(new Map())
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [backendStatus, setBackendStatus] = useState<BackendStatus>({
    online: false,
    groqConfigured: false,
    ragReady: false,
    databaseMode: 'IndexedDB',
    modeLabel: 'Offline Demo Mode',
  })

  // Clean up any legacy user/book localStorage keys so large PDFs never reside in localStorage
  useEffect(() => {
    try {
      localStorage.removeItem('readhelp_user_v1')
      localStorage.removeItem('readhelp_auth_token')
      localStorage.removeItem('readhelp_books_v1')
    } catch {
      // ignore
    }
  }, [])

  // Persist small preferences, vocabulary, and stats locally
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VOCAB, JSON.stringify(vocabulary))
  }, [vocabulary])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ANALYTICS, JSON.stringify(analytics))
  }, [analytics])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RECENT_LOOKUPS, JSON.stringify(recentLookups))
  }, [recentLookups])

  // Persist books in IndexedDB whenever books change and offline caching is enabled
  useEffect(() => {
    if (settings.allowOfflineBookCache && books.length > 0) {
      void saveBooksLocally(books)
    }
  }, [books, settings.allowOfflineBookCache])

  const setActiveBookId = useCallback((id: string) => {
    setActiveBookIdState(id)
    localStorage.setItem(STORAGE_KEYS.ACTIVE_BOOK, id)
  }, [])

  const activeBook =
    books.find((b) => b.id === activeBookId) || (books.length > 0 ? books[0] : null)

  const syncFromBackend = useCallback(async () => {
    const localBooks = await getLocalBooks()
    if (localBooks.length > 0) {
      setBooks((prev) => (prev.length === 0 ? localBooks : prev))
    }

    const status = await api.getHealth()
    setBackendStatus(status)
    if (!status.online) return

    try {
      const [remoteBooks, remoteVocab, remoteAnalytics] = await Promise.all([
        api.listBooks(),
        api.listVocabulary(),
        api.getAnalytics(),
      ])
      setBooks((prev) => {
        // Keep any locally-loaded sample or local-only books alongside backend books
        const localOnly = prev.filter(
          (b) => b.id.startsWith('local-') || b.id.startsWith('sample-')
        )
        const merged = [...remoteBooks]
        for (const lb of localOnly) {
          if (!merged.some((rb) => rb.id === lb.id)) merged.push(lb)
        }
        return merged
      })
      setVocabulary(remoteVocab)
      setAnalytics(remoteAnalytics)
    } catch {
      // Backend unavailable; rely on local IndexedDB + localStorage state
    }
  }, [])

  useEffect(() => {
    void syncFromBackend()
  }, [syncFromBackend])

  // Track online/offline transitions & flush queued reading progress on reconnect
  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true)
      const pending = getPendingProgressQueue()
      if (pending.length > 0) {
        for (const item of pending) {
          if (item.bookId.startsWith('local-') || item.bookId.startsWith('sample-')) continue
          try {
            await api.saveReadingProgress(item.bookId, {
              currentPage: item.currentPage,
              bookmarks: item.bookmarks,
              readingSecondsDelta: item.readingSecondsDelta,
              listeningSecondsDelta: item.listeningSecondsDelta,
            })
          } catch {
            // Keep silent if backend is unreachable
          }
        }
        clearPendingProgressQueue()
      }
      void syncFromBackend()
    }
    const handleOffline = () => {
      setIsOnline(false)
      setBackendStatus((prev) => ({
        ...prev,
        online: false,
        modeLabel: 'Offline Demo Mode',
      }))
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [syncFromBackend])

  const refreshBackendStatus = useCallback(async () => {
    await syncFromBackend()
  }, [syncFromBackend])

  const clearOfflineBookCache = async () => {
    await clearAllOfflineBooks()
  }

  const updateSettings = (patch: Partial<ReaderSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const recordAnalyticsDelta = (opts: {
    readingSeconds?: number
    listeningSeconds?: number
    wordsDelta?: number
    pagesDelta?: number
  }) => {
    setAnalytics((prev) => {
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      const todayLabel = days[new Date().getDay()]
      const weeklyActivity = prev.weeklyActivity.map((pt) => {
        if (pt.day !== todayLabel) return pt
        return {
          ...pt,
          readingMinutes: Number(
            (pt.readingMinutes + (opts.readingSeconds || 0) / 60).toFixed(1)
          ),
          listeningMinutes: Number(
            (pt.listeningMinutes + (opts.listeningSeconds || 0) / 60).toFixed(1)
          ),
          wordsLearned: Math.max(0, pt.wordsLearned + (opts.wordsDelta || 0)),
        }
      })
      const nextWords = Math.max(0, prev.wordsLearned + (opts.wordsDelta || 0))
      const vocabGrowth = prev.vocabularyGrowth.map((pt, idx) =>
        idx === prev.vocabularyGrowth.length - 1 ? { ...pt, totalWords: nextWords } : pt
      )
      return {
        ...prev,
        totalReadingSeconds: prev.totalReadingSeconds + (opts.readingSeconds || 0),
        totalListeningSeconds: prev.totalListeningSeconds + (opts.listeningSeconds || 0),
        wordsLearned: nextWords,
        totalPagesCompleted: Math.max(0, prev.totalPagesCompleted + (opts.pagesDelta || 0)),
        weeklyActivity,
        vocabularyGrowth: vocabGrowth,
      }
    })
  }

  const uploadPdfBook = async (file: File, onProgress?: (pct: number) => void): Promise<Book> => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      throw new Error('Only PDF files (.pdf) are supported.')
    }
    const maxBytes = 50 * 1024 * 1024
    if (file.size > maxBytes) {
      throw new Error('File exceeds the 50 MB size limit.')
    }

    onProgress?.(10)
    const extracted = await extractPdfLocally(file, (pct) => {
      onProgress?.(10 + Math.round(pct * 0.4))
    })

    if (backendStatus.online) {
      const uploaded = await api.uploadBook(
        file,
        {
          title: extracted.title,
          author: extracted.author,
          coverThumbnail: extracted.coverThumbnail,
        },
        (pct) => onProgress?.(50 + Math.round(pct * 0.5))
      )
      if (settings.allowOfflineBookCache) {
        await saveBookLocally(uploaded)
        await savePdfFileLocally(uploaded.id, file)
      }
      setBooks((prev) => [uploaded, ...prev])
      setActiveBookId(uploaded.id)
      setAnalytics((prev) => ({ ...prev, totalBooksRead: prev.totalBooksRead + 1 }))
      return uploaded
    }

    onProgress?.(100)
    const newBook: Book = {
      id: `local-${Date.now()}`,
      title: extracted.title,
      author: extracted.author,
      coverColor: COVER_PALETTES[books.length % COVER_PALETTES.length],
      coverThumbnail: extracted.coverThumbnail,
      totalPages: extracted.totalPages,
      currentPage: 1,
      progressPercent: Math.round((1 / Math.max(1, extracted.totalPages)) * 100),
      lastOpenedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      fileSizeBytes: file.size,
      bookmarks: [],
      pages: extracted.pages,
      ragIndexed: false,
      completed: extracted.totalPages === 1,
    }
    if (settings.allowOfflineBookCache) {
      await saveBookLocally(newBook)
      await savePdfFileLocally(newBook.id, file)
    }
    setBooks((prev) => [newBook, ...prev])
    setActiveBookId(newBook.id)
    setAnalytics((prev) => ({
      ...prev,
      totalBooksRead: prev.totalBooksRead + 1,
      totalPagesCompleted: prev.totalPagesCompleted + 1,
    }))
    return newBook
  }

  const loadSampleBook = async (): Promise<Book> => {
    const existing = books.find((b) => b.id === SAMPLE_BOOK.id || b.isSample)
    if (existing) {
      setActiveBookId(existing.id)
      return existing
    }
    const sample: Book = {
      ...SAMPLE_BOOK,
      lastOpenedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    }
    if (settings.allowOfflineBookCache) {
      await saveBookLocally(sample)
    }
    setBooks((prev) => [sample, ...prev])
    setActiveBookId(sample.id)
    setAnalytics((prev) => ({
      ...prev,
      totalBooksRead: Math.max(prev.totalBooksRead, 1),
      totalPagesCompleted: Math.max(prev.totalPagesCompleted, 1),
    }))
    return sample
  }

  const renameBook = async (bookId: string, title: string, author?: string) => {
    const trimmed = title.trim()
    if (!trimmed) throw new Error('Book title cannot be empty.')
    if (backendStatus.online && !bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      const updated = await api.renameBook(bookId, trimmed, author)
      setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)))
      if (settings.allowOfflineBookCache) await saveBookLocally(updated)
      return
    }
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b
        const updated = {
          ...b,
          title: trimmed,
          author: author !== undefined ? author.trim() || b.author : b.author,
        }
        if (settings.allowOfflineBookCache) void saveBookLocally(updated)
        return updated
      })
    )
  }

  const deleteBook = async (bookId: string) => {
    if (backendStatus.online && !bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      await api.deleteBook(bookId)
    }
    await deleteLocalBook(bookId)
    setBooks((prev) => {
      const next = prev.filter((b) => b.id !== bookId)
      if (activeBookId === bookId) {
        setActiveBookId(next[0]?.id || '')
      }
      return next
    })
  }

  const updateBookProgress = async (
    bookId: string,
    currentPage: number,
    options?: { bookmarks?: number[]; readingSecondsDelta?: number; listeningSecondsDelta?: number }
  ) => {
    const target = books.find((b) => b.id === bookId)
    if (!target) return
    const clampedPage = Math.max(1, Math.min(target.totalPages, currentPage))
    const progressPercent = Math.round((clampedPage / Math.max(1, target.totalPages)) * 100)
    const completed = clampedPage >= target.totalPages

    if (backendStatus.online && !bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      try {
        const updated = await api.saveReadingProgress(bookId, {
          currentPage: clampedPage,
          bookmarks: options?.bookmarks,
          readingSecondsDelta: options?.readingSecondsDelta,
          listeningSecondsDelta: options?.listeningSecondsDelta,
        })
        setBooks((prev) => prev.map((b) => (b.id === bookId ? updated : b)))
        if (settings.allowOfflineBookCache) void saveBookLocally(updated)
        const remoteAnalytics = await api.getAnalytics()
        setAnalytics(remoteAnalytics)
        return
      } catch {
        // Queue for sync once reconnected
      }
    }

    if (!bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      queueProgressSync({
        bookId,
        currentPage: clampedPage,
        bookmarks: options?.bookmarks,
        readingSecondsDelta: options?.readingSecondsDelta,
        listeningSecondsDelta: options?.listeningSecondsDelta,
        updatedAt: new Date().toISOString(),
      })
    }

    const pageDelta = clampedPage > target.currentPage ? clampedPage - target.currentPage : 0
    const becameCompleted = completed && !target.completed

    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== bookId) return b
        const updated = {
          ...b,
          currentPage: clampedPage,
          progressPercent,
          completed,
          bookmarks: options?.bookmarks ?? b.bookmarks,
          lastOpenedAt: new Date().toISOString(),
        }
        if (settings.allowOfflineBookCache) void saveBookLocally(updated)
        return updated
      })
    )

    if (becameCompleted) {
      setAnalytics((prev) => ({ ...prev, booksCompleted: prev.booksCompleted + 1 }))
    }
    if (options?.readingSecondsDelta || options?.listeningSecondsDelta || pageDelta > 0) {
      recordAnalyticsDelta({
        readingSeconds: options?.readingSecondsDelta,
        listeningSeconds: options?.listeningSecondsDelta,
        pagesDelta: pageDelta,
      })
    }
  }

  const toggleBookmark = async (bookId: string, pageNumber: number) => {
    const target = books.find((b) => b.id === bookId)
    if (!target) return
    const exists = target.bookmarks.includes(pageNumber)
    const nextBookmarks = exists
      ? target.bookmarks.filter((p) => p !== pageNumber)
      : [...target.bookmarks, pageNumber].sort((a, b) => a - b)
    await updateBookProgress(bookId, target.currentPage, { bookmarks: nextBookmarks })
  }

  const lookupWord = async (
    word: string,
    contextSentence?: string,
    paragraph?: string,
    bookId?: string,
    pageNumber?: number
  ): Promise<DictionaryEntry> => {
    const cacheKey = `${word.trim().toLowerCase()}|${settings.nativeLanguage}|${(contextSentence || '').trim()}|${(paragraph || '').trim()}`
    const cached = dictionaryCacheRef.current.get(cacheKey)
    if (cached) {
      return { ...cached, cached: true }
    }

    if (!isOnline) {
      throw new Error('You are offline. Live Groq AI Dictionary requires an internet connection.')
    }

    const entry = await api.explainWord({
      word,
      nativeLanguage: settings.nativeLanguage,
      sentence: contextSentence,
      paragraph,
      pageNumber,
      bookId,
    })

    if (dictionaryCacheRef.current.size >= 250) {
      const oldest = dictionaryCacheRef.current.keys().next().value
      if (oldest) dictionaryCacheRef.current.delete(oldest)
    }
    dictionaryCacheRef.current.set(cacheKey, entry)

    const newItem: RecentLookupItem = {
      word: entry.word,
      partOfSpeech: entry.partOfSpeech,
      phonetic: entry.phonetic,
      shortMeaning: entry.simpleExplanation || entry.englishMeaning,
      marathiMeaning: entry.marathiMeaning,
      hindiMeaning: entry.hindiMeaning,
      pageNumber: pageNumber || 1,
      timestamp: new Date().toISOString(),
    }
    setRecentLookups((prev) => {
      const deduped = prev.filter((r) => r.word.toLowerCase() !== newItem.word.toLowerCase())
      return [newItem, ...deduped].slice(0, 12)
    })
    return entry
  }

  const saveWord = async (
    entry: DictionaryEntry,
    bookId: string,
    bookTitle: string,
    pageNumber: number
  ): Promise<VocabularyWord> => {
    const existing = vocabulary.find(
      (v) => v.word.toLowerCase() === entry.word.toLowerCase() && v.nativeLanguage === entry.nativeLanguage
    )
    if (existing) return existing

    if (backendStatus.online) {
      try {
        const created = await api.saveVocabularyWord({
          word: entry.word,
          phonetic: entry.phonetic,
          partOfSpeech: entry.partOfSpeech,
          englishMeaning: entry.englishMeaning,
          nativeLanguage: entry.nativeLanguage,
          nativeTranslation: entry.nativeTranslation,
          exampleSentence: entry.exampleSentence,
          synonyms: entry.synonyms,
          bookId,
          bookTitle,
          pageNumber,
        })
        setVocabulary((prev) => [created, ...prev])
        recordAnalyticsDelta({ wordsDelta: 1 })
        return created
      } catch {
        // fallback local save
      }
    }

    const newWord: VocabularyWord = {
      id: `word-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      word: entry.word,
      phonetic: entry.phonetic,
      partOfSpeech: entry.partOfSpeech,
      englishMeaning: entry.englishMeaning,
      nativeLanguage: entry.nativeLanguage,
      nativeTranslation: entry.nativeTranslation,
      exampleSentence: entry.exampleSentence,
      synonyms: entry.synonyms,
      bookId,
      bookTitle,
      pageNumber,
      mastered: false,
      createdAt: new Date().toISOString(),
    }
    setVocabulary((prev) => [newWord, ...prev])
    recordAnalyticsDelta({ wordsDelta: 1 })
    return newWord
  }

  const deleteWord = async (wordId: string) => {
    if (backendStatus.online && !wordId.startsWith('word-')) {
      try {
        await api.deleteVocabularyWord(wordId)
      } catch {
        // ignore if local only
      }
    }
    setVocabulary((prev) => prev.filter((w) => w.id !== wordId))
    recordAnalyticsDelta({ wordsDelta: -1 })
  }

  const toggleWordMastered = async (wordId: string) => {
    const target = vocabulary.find((w) => w.id === wordId)
    if (!target) return
    const nextState = !target.mastered
    if (backendStatus.online && !wordId.startsWith('word-')) {
      try {
        const updated = await api.toggleVocabularyMastered(wordId, nextState)
        setVocabulary((prev) => prev.map((w) => (w.id === wordId ? updated : w)))
        return
      } catch {
        // fallback local
      }
    }
    setVocabulary((prev) =>
      prev.map((w) => (w.id === wordId ? { ...w, mastered: nextState } : w))
    )
  }

  const getChatHistory = async (bookId: string): Promise<ChatMessage[]> => {
    if (backendStatus.online && !bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      try {
        return await api.getChatHistory(bookId)
      } catch {
        // fallback local
      }
    }
    const all = loadArrayJson<Record<string, ChatMessage[]>>(STORAGE_KEYS.CHATS, {})
    return all[bookId] || []
  }

  const saveLocalChatHistory = (bookId: string, messages: ChatMessage[]) => {
    const all = loadArrayJson<Record<string, ChatMessage[]>>(STORAGE_KEYS.CHATS, {})
    all[bookId] = messages
    localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify(all))
  }

  const clearChatHistory = async (bookId: string) => {
    if (backendStatus.online && !bookId.startsWith('local-') && !bookId.startsWith('sample-')) {
      try {
        await api.clearChatHistory(bookId)
      } catch {
        // ignore
      }
    }
    saveLocalChatHistory(bookId, [])
  }

  return (
    <AppContext.Provider
      value={{
        isOnline,
        backendStatus,
        books,
        activeBook,
        vocabulary,
        settings,
        analytics,
        globalSearch,
        setGlobalSearch,
        focusMode,
        setFocusMode,
        recentLookups,
        setActiveBookId,
        clearOfflineBookCache,
        updateSettings,
        uploadPdfBook,
        loadSampleBook,
        renameBook,
        deleteBook,
        updateBookProgress,
        toggleBookmark,
        lookupWord,
        saveWord,
        deleteWord,
        toggleWordMastered,
        getChatHistory,
        saveLocalChatHistory,
        clearChatHistory,
        refreshBackendStatus,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

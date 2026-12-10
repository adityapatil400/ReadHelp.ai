import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Headphones,
  Languages,
  Maximize2,
  Minimize2,
  Moon,
  MoreHorizontal,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { AiTutorPanel } from '@/components/AiTutorPanel'
import { DictionaryPanel } from '@/components/DictionaryPanel'
import { InlineListenBar } from '@/components/pdf/InlineListenBar'
import {
  PdfDocumentViewer,
  PdfViewerHandle,
  PdfZoomMode,
} from '@/components/pdf/PdfDocumentViewer'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import {
  NormalizedRect,
  TextSelectionActionHit,
  WordInteractionHit,
} from '@/lib/pdfWordInteraction'
import { ttsProvider } from '@/lib/tts'
import { cn } from '@/lib/utils'
import {
  DictionaryEntry,
  DifficultyThreshold,
  HighlightMode,
  ReadingTheme,
} from '@/types'

interface SelectedWordState {
  pageNumber: number
  word: string
  contextSentence: string
  paragraph: string
  highlightRect: NormalizedRect
  popupRect: { top: number; left: number }
}

interface SelectedSnippetState {
  pageNumber: number
  text: string
  isCodeLike: boolean
  popupRect: { top: number; left: number }
}

const SURFACE_THEMES: Record<ReadingTheme, string> = {
  light: 'border-slate-200/90 bg-[#F1F3F6]',
  sepia: 'border-[#E2D6BD] bg-[#EDE3CE]',
  dark: 'border-slate-800 bg-[#111318]',
  slate: 'border-slate-800 bg-[#111318]',
}

export function ReadModePage() {
  const {
    books,
    activeBook,
    setActiveBookId,
    vocabulary,
    recentLookups,
    settings,
    focusMode,
    setFocusMode,
    updateSettings,
    updateBookProgress,
    toggleBookmark,
    lookupWord,
    saveWord,
    loadSampleBook,
  } = useApp()

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const pdfViewerRef = useRef<PdfViewerHandle | null>(null)
  const viewerShellRef = useRef<HTMLDivElement | null>(null)
  const lookupSeqRef = useRef(0)

  const [rightTab, setRightTab] = useState<'dictionary' | 'tutor'>(() =>
    searchParams.get('tab') === 'tutor' ? 'tutor' : 'dictionary'
  )
  const [listenOpen, setListenOpen] = useState<boolean>(
    () => searchParams.get('listen') === '1'
  )
  const [overflowOpen, setOverflowOpen] = useState(false)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // PDF viewer state
  const [zoomMode, setZoomMode] = useState<PdfZoomMode>('fit-width')
  const [customScale, setCustomScale] = useState<number>(1.15)
  const [effectiveScale, setEffectiveScale] = useState<number>(1.0)
  const [detectedTotalPages, setDetectedTotalPages] = useState<number | null>(null)
  const [pageInput, setPageInput] = useState<string>('1')

  // Search state
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchMatchingPages, setSearchMatchingPages] = useState<number[]>([])
  const [searchMatchIdx, setSearchMatchIdx] = useState(0)

  // Word & Selection AI state
  const [selectedWord, setSelectedWord] = useState<SelectedWordState | null>(null)
  const [selectedSnippet, setSelectedSnippet] = useState<SelectedSnippetState | null>(null)
  const [dictEntry, setDictEntry] = useState<DictionaryEntry | null>(null)
  const [dictLoading, setDictLoading] = useState(false)
  const [dictError, setDictError] = useState<string | null>(null)
  const [savingWord, setSavingWord] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [sessionWordsSaved, setSessionWordsSaved] = useState(0)
  const [tutorTrigger, setTutorTrigger] = useState<{
    id: number
    prompt: string
    contextText?: string
  } | null>(null)

  const [speaking, setSpeaking] = useState(false)
  const speechSupported = ttsProvider.isSupported()
  const isDark = settings.theme === 'dark' || settings.theme === 'slate'

  // Sync URL query hints (?listen=1, ?tab=tutor)
  useEffect(() => {
    if (searchParams.get('listen') === '1') setListenOpen(true)
    if (searchParams.get('tab') === 'tutor') {
      setRightTab('tutor')
      setMobileSheetOpen(true)
    }
  }, [searchParams])

  // Exit focus mode cleanly on unmount
  useEffect(() => {
    return () => setFocusMode(false)
  }, [setFocusMode])

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  const currentPageNum = activeBook?.currentPage || 1
  const totalPages = detectedTotalPages || activeBook?.totalPages || 1
  const isBookmarked = Boolean(activeBook?.bookmarks.includes(currentPageNum))

  // Estimated reading time remaining across pages >= currentPageNum
  const minutesLeft = useMemo(() => {
    if (!activeBook) return 0
    const remainingWords = activeBook.pages
      .filter((p) => p.pageNumber >= currentPageNum)
      .reduce((sum, p) => sum + (p.wordCount || 140), 0)
    const fallbackWords = Math.max(1, totalPages - currentPageNum + 1) * 160
    const words = remainingWords > 0 ? remainingWords : fallbackWords
    return Math.max(1, Math.round(words / Math.max(80, settings.readingSpeedWpm)))
  }, [activeBook, currentPageNum, totalPages, settings.readingSpeedWpm])

  useEffect(() => {
    setPageInput(String(currentPageNum))
  }, [currentPageNum])

  useEffect(() => {
    setDetectedTotalPages(null)
    setSelectedWord(null)
    setSelectedSnippet(null)
    setSearchQuery('')
    setSearchMatchingPages([])
    setSearchMatchIdx(0)
  }, [activeBook?.id])

  // Track active reading time every 15 seconds
  useEffect(() => {
    if (!activeBook) return
    const timer = window.setInterval(() => {
      void updateBookProgress(activeBook.id, activeBook.currentPage, {
        readingSecondsDelta: 15,
      })
    }, 15000)
    return () => window.clearInterval(timer)
  }, [activeBook?.id, activeBook?.currentPage])

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedWord(null)
        setSelectedSnippet(null)
        setOverflowOpen(false)
        setSearchOpen(false)
        if (focusMode) setFocusMode(false)
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [focusMode, setFocusMode])

  const savedWordsLower = useMemo(
    () => new Set(vocabulary.map((v) => v.word.trim().toLowerCase()).filter(Boolean)),
    [vocabulary]
  )

  const recentWordsLower = useMemo(
    () => new Set(recentLookups.map((r) => r.word.trim().toLowerCase()).filter(Boolean)),
    [recentLookups]
  )

  const alreadyInVocab = useMemo(() => {
    if (!dictEntry) return false
    return vocabulary.some(
      (v) =>
        v.word.toLowerCase() === dictEntry.word.toLowerCase() &&
        v.nativeLanguage === settings.nativeLanguage
    )
  }, [dictEntry, vocabulary, settings.nativeLanguage])

  const executeWordLookup = useCallback(
    async (word: string, contextSentence: string, paragraph: string, pageNumber: number) => {
      const seq = ++lookupSeqRef.current
      setDictLoading(true)
      setDictError(null)
      try {
        const entry = await lookupWord(
          word,
          contextSentence,
          paragraph,
          activeBook?.id,
          pageNumber
        )
        if (seq === lookupSeqRef.current) {
          setDictEntry(entry)
        }
      } catch (err) {
        if (seq === lookupSeqRef.current) {
          setDictEntry(null)
          setDictError(
            err instanceof Error
              ? err.message
              : 'Unable to explain this word right now. Please retry.'
          )
        }
      } finally {
        if (seq === lookupSeqRef.current) {
          setDictLoading(false)
        }
      }
    },
    [activeBook?.id, lookupWord]
  )

  const handleWordInteract = useCallback(
    (hit: WordInteractionHit & { pageNumber: number }) => {
      setSelectedSnippet(null)
      const rect = hit.anchorClientRect
      const popupWidth = 340
      const left = Math.max(
        16,
        Math.min(
          window.innerWidth - popupWidth - 16,
          rect.left + rect.width / 2 - popupWidth / 2
        )
      )
      const showAbove = rect.bottom + 280 > window.innerHeight
      const top = showAbove ? Math.max(72, rect.top - 260) : rect.bottom + 10

      setSelectedWord({
        pageNumber: hit.pageNumber,
        word: hit.word,
        contextSentence: hit.sentence,
        paragraph: hit.paragraph,
        highlightRect: hit.rect,
        popupRect: { top, left },
      })
      setRightTab('dictionary')
      setJustSaved(false)
      void executeWordLookup(hit.word, hit.sentence, hit.paragraph, hit.pageNumber)
    },
    [executeWordLookup]
  )

  const handleTextSelection = useCallback(
    (hit: TextSelectionActionHit & { pageNumber: number }) => {
      setSelectedWord(null)
      const rect = hit.anchorClientRect
      const pillWidth = 285
      const left = Math.max(
        16,
        Math.min(
          window.innerWidth - pillWidth - 16,
          rect.left + rect.width / 2 - pillWidth / 2
        )
      )
      const top = rect.top > 96 ? rect.top - 48 : rect.bottom + 10

      setSelectedSnippet({
        pageNumber: hit.pageNumber,
        text: hit.text,
        isCodeLike: hit.isCodeLike,
        popupRect: { top, left },
      })
    },
    []
  )

  const handleQuickTutorAction = useCallback(
    (prompt: string, contextText?: string) => {
      setSelectedSnippet(null)
      setSelectedWord(null)
      if (focusMode) setFocusMode(false)
      setRightTab('tutor')
      setMobileSheetOpen(true)
      setTutorTrigger({ id: Date.now(), prompt, contextText })
    },
    [focusMode, setFocusMode]
  )

  const handleSelectRecentWord = useCallback(
    (word: string, pageNum: number) => {
      setRightTab('dictionary')
      void executeWordLookup(word, '', '', pageNum)
    },
    [executeWordLookup]
  )

  const handleRetryLookup = () => {
    if (!selectedWord) return
    void executeWordLookup(
      selectedWord.word,
      selectedWord.contextSentence,
      selectedWord.paragraph,
      selectedWord.pageNumber
    )
  }

  // Re-lookup if native language changes while a word is displayed
  useEffect(() => {
    if (selectedWord) {
      void executeWordLookup(
        selectedWord.word,
        selectedWord.contextSentence,
        selectedWord.paragraph,
        selectedWord.pageNumber
      )
    } else if (dictEntry) {
      void executeWordLookup(dictEntry.word, '', '', currentPageNum)
    }
  }, [settings.nativeLanguage])

  const speakWord = (word: string) => {
    if (!speechSupported) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(word)
    u.lang = 'en-US'
    u.rate = 0.9
    const allVoices = window.speechSynthesis.getVoices()
    const chosenVoice =
      (settings.ttsVoiceUri && allVoices.find((v) => v.voiceURI === settings.ttsVoiceUri)) ||
      allVoices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
      allVoices.find((v) => v.lang.toLowerCase().startsWith('en'))
    if (chosenVoice) {
      u.voice = chosenVoice
      u.lang = chosenVoice.lang
    }
    u.onstart = () => setSpeaking(true)
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(u)
  }

  const handleSaveWord = async () => {
    if (!dictEntry || !activeBook) return
    setSavingWord(true)
    try {
      await saveWord(
        dictEntry,
        activeBook.id,
        activeBook.title,
        selectedWord?.pageNumber || currentPageNum
      )
      if (!alreadyInVocab && !justSaved) {
        setSessionWordsSaved((c) => c + 1)
      }
      setJustSaved(true)
    } finally {
      setSavingWord(false)
    }
  }

  const handleScrollProgressPageChange = useCallback(
    (pageNum: number) => {
      if (!activeBook) return
      const clamped = Math.max(1, Math.min(totalPages, pageNum))
      if (clamped !== activeBook.currentPage) {
        void updateBookProgress(activeBook.id, clamped)
      }
    },
    [activeBook, totalPages, updateBookProgress]
  )

  const goToPage = useCallback(
    (pageNum: number) => {
      if (!activeBook) return
      const clamped = Math.max(1, Math.min(totalPages, pageNum))
      setPageInput(String(clamped))
      void updateBookProgress(activeBook.id, clamped)
      pdfViewerRef.current?.scrollToPage(clamped)
    },
    [activeBook, totalPages, updateBookProgress]
  )

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseInt(pageInput, 10)
    if (!Number.isNaN(parsed)) {
      goToPage(parsed)
    } else {
      setPageInput(String(currentPageNum))
    }
  }

  const handleZoomIn = () => {
    const next = Math.min(2.6, Number((effectiveScale + 0.15).toFixed(2)))
    setZoomMode('custom')
    setCustomScale(next)
  }

  const handleZoomOut = () => {
    const next = Math.max(0.5, Number((effectiveScale - 0.15).toFixed(2)))
    setZoomMode('custom')
    setCustomScale(next)
  }

  const toggleFullscreen = async () => {
    const target = viewerShellRef.current
    if (!target) return
    try {
      if (!document.fullscreenElement) {
        await target.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore if blocked
    }
  }

  const handleSearchMatchesChange = useCallback((pages: number[]) => {
    setSearchMatchingPages(pages)
    setSearchMatchIdx(0)
    if (pages.length > 0) {
      pdfViewerRef.current?.scrollToPage(pages[0])
    }
  }, [])

  const jumpSearchMatch = (delta: number) => {
    if (searchMatchingPages.length === 0) return
    const nextIdx =
      (searchMatchIdx + delta + searchMatchingPages.length) % searchMatchingPages.length
    setSearchMatchIdx(nextIdx)
    goToPage(searchMatchingPages[nextIdx])
  }

  if (!activeBook) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              Select or Upload a Book to Start Reading
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Upload any textbook, lab manual, or research paper PDF. Click any word for instant
              English, Marathi, and Hindi explanations.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => navigate('/library')}>
                <Upload className="h-4 w-4" />
                Go to My Library
              </Button>
              <Button variant="outline" onClick={() => void loadSampleBook()}>
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Load Sample Book
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const normalizedTheme: 'light' | 'sepia' | 'dark' =
    settings.theme === 'slate' ? 'dark' : settings.theme

  const panelContent = (
    <>
      <div
        className={cn(
          'grid grid-cols-2 border-b p-1.5',
          isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-100 bg-slate-50/70'
        )}
      >
        <button
          type="button"
          onClick={() => setRightTab('dictionary')}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition',
            rightTab === 'dictionary'
              ? isDark
                ? 'bg-[#1E2230] text-indigo-300 shadow-sm'
                : 'bg-white text-indigo-700 shadow-sm'
              : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Languages className="h-3.5 w-3.5" />
          AI Dictionary
        </button>
        <button
          type="button"
          onClick={() => setRightTab('tutor')}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition',
            rightTab === 'tutor'
              ? isDark
                ? 'bg-[#1E2230] text-indigo-300 shadow-sm'
                : 'bg-white text-indigo-700 shadow-sm'
              : isDark
                ? 'text-slate-400 hover:text-slate-200'
                : 'text-slate-600 hover:text-slate-900'
          )}
        >
          <Bot className="h-3.5 w-3.5" />
          AI Tutor
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rightTab === 'dictionary' ? (
          <DictionaryPanel
            entry={dictEntry}
            loading={dictLoading}
            error={dictError}
            selectedWordText={selectedWord?.word}
            selectedPageSentence={selectedWord?.contextSentence}
            selectedSnippet={
              selectedSnippet
                ? {
                    text: selectedSnippet.text,
                    isCodeLike: selectedSnippet.isCodeLike,
                    pageNumber: selectedSnippet.pageNumber,
                  }
                : null
            }
            nativeLanguage={settings.nativeLanguage}
            theme={settings.theme}
            serifReadingUi={settings.serifReadingUi}
            alreadySaved={alreadyInVocab || justSaved}
            savingWord={savingWord}
            speechSupported={speechSupported}
            speaking={speaking}
            bookmarks={activeBook.bookmarks}
            currentPageNum={currentPageNum}
            recentLookups={recentLookups}
            onRetry={handleRetryLookup}
            onDismissError={() => setDictError(null)}
            onSpeak={speakWord}
            onSaveWord={() => void handleSaveWord()}
            onSelectLanguage={(lang) => updateSettings({ nativeLanguage: lang })}
            onGoToPage={goToPage}
            onQuickTutorAction={handleQuickTutorAction}
            onSelectRecentWord={handleSelectRecentWord}
          />
        ) : (
          <AiTutorPanel
            book={activeBook}
            currentPage={currentPageNum}
            selectedContext={selectedWord?.contextSentence || selectedSnippet?.text}
            theme={settings.theme}
            externalPrompt={tutorTrigger}
            compact
          />
        )}
      </div>
    </>
  )

  return (
    <div
      ref={viewerShellRef}
      className={cn(
        'mx-auto flex max-w-[1460px] flex-col gap-3',
        focusMode || isFullscreen
          ? 'h-[calc(100vh-1.5rem)]'
          : 'h-[calc(100vh-7.25rem)]'
      )}
    >
      {/* Calm 3-Zone Reader Toolbar: Navigation | View | Actions */}
      <div
        className={cn(
          'flex flex-col gap-2 rounded-xl border px-3 py-2 shadow-soft transition-colors',
          isDark
            ? 'border-slate-800 bg-[#161922] text-slate-100'
            : 'border-slate-200/90 bg-white text-slate-900'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          {/* ZONE 1: Navigation (File Name & Page Controls) */}
          <div className="flex items-center gap-1.5 min-w-0">
            {books.length > 1 ? (
              <select
                aria-label="Select book"
                value={activeBook.id}
                onChange={(e) => setActiveBookId(e.target.value)}
                className={cn(
                  'max-w-[140px] sm:max-w-[165px] truncate rounded-lg border px-2 py-1 text-xs font-semibold focus:outline-none',
                  isDark
                    ? 'border-slate-700 bg-slate-800 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-900'
                )}
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            ) : (
              <h1 className="max-w-[165px] truncate text-xs font-semibold sm:text-sm">
                {activeBook.title}
              </h1>
            )}

            <div
              className={cn(
                'flex items-center gap-0.5 rounded-lg border px-1 py-0.5',
                isDark ? 'border-slate-700 bg-slate-800/80' : 'border-slate-200 bg-slate-50/80'
              )}
            >
              <button
                type="button"
                disabled={currentPageNum <= 1}
                onClick={() => goToPage(currentPageNum - 1)}
                aria-label="Previous page"
                title="Previous page"
                className="rounded p-1 hover:bg-indigo-500/15 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <form onSubmit={handlePageInputSubmit} className="flex items-center gap-1 px-1">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Page number"
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  onBlur={() => {
                    const parsed = parseInt(pageInput, 10)
                    if (!Number.isNaN(parsed) && parsed !== currentPageNum) {
                      goToPage(parsed)
                    } else {
                      setPageInput(String(currentPageNum))
                    }
                  }}
                  className={cn(
                    'w-9 rounded border px-1 py-0.5 text-center text-xs font-semibold focus:outline-none',
                    isDark
                      ? 'border-slate-600 bg-slate-900 text-slate-100'
                      : 'border-slate-200 bg-white text-slate-800'
                  )}
                />
                <span className="text-xs text-slate-400">/ {totalPages}</span>
              </form>
              <button
                type="button"
                disabled={currentPageNum >= totalPages}
                onClick={() => goToPage(currentPageNum + 1)}
                aria-label="Next page"
                title="Next page"
                className="rounded p-1 hover:bg-indigo-500/15 disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* ZONE 2: View (Zoom, Fit Width/Page, Theme Switcher, Focus Mode) */}
          <div
            className={cn(
              'flex flex-wrap items-center gap-1.5 lg:border-x lg:px-2',
              isDark ? 'lg:border-slate-800' : 'lg:border-slate-200/80'
            )}
          >
            <div
              className={cn(
                'flex items-center rounded-lg border',
                isDark ? 'border-slate-700 bg-slate-800/70' : 'border-slate-200 bg-white'
              )}
            >
              <button
                type="button"
                onClick={handleZoomOut}
                aria-label="Zoom out"
                title="Zoom out"
                className="px-1.5 py-1 hover:bg-indigo-500/10"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[40px] text-center text-[11px] font-semibold">
                {Math.round(effectiveScale * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                aria-label="Zoom in"
                title="Zoom in"
                className="px-1.5 py-1 hover:bg-indigo-500/10"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              className={cn(
                'hidden sm:flex items-center rounded-lg border p-0.5 text-[11px] font-medium',
                isDark ? 'border-slate-700 bg-slate-800/70' : 'border-slate-200 bg-slate-50'
              )}
            >
              <button
                type="button"
                onClick={() => setZoomMode('fit-width')}
                className={cn(
                  'rounded-md px-2 py-0.5 transition',
                  zoomMode === 'fit-width'
                    ? isDark
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-indigo-700 shadow-sm'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Fit width
              </button>
              <button
                type="button"
                onClick={() => setZoomMode('fit-page')}
                className={cn(
                  'rounded-md px-2 py-0.5 transition',
                  zoomMode === 'fit-page'
                    ? isDark
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-indigo-700 shadow-sm'
                    : isDark
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Fit page
              </button>
            </div>

            {/* Light / Sepia / Dark Theme Switcher */}
            <div
              className={cn(
                'hidden md:flex items-center rounded-lg border p-0.5 text-[11px] font-medium',
                isDark ? 'border-slate-700 bg-slate-800/70' : 'border-slate-200 bg-slate-50'
              )}
              role="group"
              aria-label="Reading theme"
            >
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                title="Light theme"
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition',
                  normalizedTheme === 'light'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600'
                )}
              >
                <Sun className="h-3 w-3" />
                Light
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'sepia' })}
                title="Warm sepia theme"
                className={cn(
                  'rounded-md px-1.5 py-0.5 transition',
                  normalizedTheme === 'sepia'
                    ? 'bg-[#FBF6EA] text-[#5C4426] shadow-sm'
                    : isDark
                      ? 'text-slate-400 hover:text-slate-200'
                      : 'text-slate-600'
                )}
              >
                Sepia
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                title="Dark night reading theme"
                className={cn(
                  'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition',
                  normalizedTheme === 'dark'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                <Moon className="h-3 w-3" />
                Dark
              </button>
            </div>

            {/* Focus Mode Button */}
            <Button
              variant={focusMode ? 'default' : 'outline'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setFocusMode((f) => !f)}
              title="Toggle Focus Mode (hides sidebar & AI panel)"
            >
              {focusMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span className="hidden 2xl:inline">{focusMode ? 'Exit Focus' : 'Focus'}</span>
            </Button>
          </div>

          {/* ZONE 3: Actions (Find, Listen, Bookmark, ... Overflow Menu) */}
          <div className="flex items-center gap-1">
            <Button
              variant={searchOpen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setSearchOpen((o) => !o)}
              title="Find in PDF (Ctrl/Cmd+F)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Find</span>
            </Button>

            <Button
              variant={listenOpen ? 'default' : 'outline'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setListenOpen((o) => !o)}
              title="Listen to current page"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Listen</span>
            </Button>

            <Button
              variant={isBookmarked ? 'default' : 'outline'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => void toggleBookmark(activeBook.id, currentPageNum)}
              title="Bookmark page"
            >
              <Bookmark className={cn('h-3.5 w-3.5', isBookmarked && 'fill-current')} />
              <span className="hidden xl:inline">
                {isBookmarked ? 'Saved' : 'Bookmark'}
              </span>
            </Button>

            {/* "..." Overflow Menu */}
            <div className="relative">
              <Button
                variant={overflowOpen ? 'secondary' : 'outline'}
                size="icon"
                className="h-7 w-7"
                onClick={() => setOverflowOpen((o) => !o)}
                aria-label="More reader options"
                title="Download & Reader Settings"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>

              {overflowOpen && (
                <div
                  className={cn(
                    'absolute right-0 top-10 z-50 w-72 rounded-xl border p-3.5 shadow-popover space-y-3',
                    isDark
                      ? 'border-slate-700 bg-[#1B1F2B] text-slate-100'
                      : 'border-slate-200 bg-white text-slate-800'
                  )}
                >
                  <div className="flex items-center justify-between border-b border-slate-200/40 pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Reader Options
                    </span>
                    <button
                      type="button"
                      onClick={() => setOverflowOpen(false)}
                      aria-label="Close menu"
                      className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Mobile Theme Picker inside Overflow */}
                  <div className="md:hidden space-y-1.5">
                    <span className="text-xs font-medium">Theme</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['light', 'sepia', 'dark'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => updateSettings({ theme: t })}
                          className={cn(
                            'rounded-lg border px-2 py-1 text-xs font-medium capitalize',
                            normalizedTheme === t
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-slate-200/60'
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Word Highlighting Mode */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium">Word Highlighting</label>
                    <select
                      value={settings.highlightMode}
                      onChange={(e) => {
                        const mode = e.target.value as HighlightMode
                        updateSettings({
                          highlightMode: mode,
                          highlightDifficultWords: mode === 'difficult',
                        })
                      }}
                      className={cn(
                        'h-8 w-full rounded-lg border px-2 text-xs',
                        isDark
                          ? 'border-slate-700 bg-slate-900 text-slate-100'
                          : 'border-slate-200 bg-slate-50 text-slate-800'
                      )}
                    >
                      <option value="difficult">Difficult words (CEFR level)</option>
                      <option value="hover">Underline on hover only</option>
                      <option value="off">Saved &amp; recent only</option>
                    </select>
                  </div>

                  {settings.highlightMode === 'difficult' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium">Difficulty Level</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['B1', 'B2', 'C1'] as DifficultyThreshold[]).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => updateSettings({ difficultyThreshold: lvl })}
                            className={cn(
                              'rounded-lg border py-1 text-xs font-semibold transition',
                              settings.difficultyThreshold === lvl
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : isDark
                                  ? 'border-slate-700 text-slate-300'
                                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                            )}
                          >
                            {lvl}+
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Highlight Legend */}
                  <div
                    className={cn(
                      'rounded-lg border px-2.5 py-2 text-[11px] space-y-1',
                      isDark ? 'border-slate-700 bg-slate-900/50' : 'border-slate-100 bg-slate-50'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span>Difficult word</span>
                      <span className="border-b border-dotted border-indigo-500 font-medium">
                        dotted
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Saved flashcard</span>
                      <span className="border-b-2 border-solid border-indigo-600 font-medium">
                        solid
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Recently looked up</span>
                      <span className="rounded bg-amber-300/35 px-1.5 font-medium">tint</span>
                    </div>
                  </div>

                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Lookup on word hover</span>
                    <input
                      type="checkbox"
                      checked={settings.hoverDictionary}
                      onChange={(e) => updateSettings({ hoverDictionary: e.target.checked })}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between text-xs cursor-pointer">
                    <span>Serif font for AI definitions</span>
                    <input
                      type="checkbox"
                      checked={settings.serifReadingUi}
                      onChange={(e) => updateSettings({ serifReadingUi: e.target.checked })}
                      className="h-4 w-4 rounded accent-indigo-600"
                    />
                  </label>

                  <div className="border-t border-slate-200/40 pt-2.5 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOverflowOpen(false)
                        pdfViewerRef.current?.downloadPdf()
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                        isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                      )}
                    >
                      <Download className="h-3.5 w-3.5 text-indigo-500" />
                      Download original PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOverflowOpen(false)
                        void toggleFullscreen()
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                        isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                      )}
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-3.5 w-3.5 text-indigo-500" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5 text-indigo-500" />
                      )}
                      {isFullscreen ? 'Exit browser fullscreen' : 'Browser fullscreen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOverflowOpen(false)
                        navigate('/settings')
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
                        isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                      )}
                    >
                      <Settings2 className="h-3.5 w-3.5 text-indigo-500" />
                      All Preferences &amp; Tech Stack
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Expandable Search inside PDF Bar */}
        {searchOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/40 pt-2">
            <div className="flex flex-1 items-center gap-2 max-w-md">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search inside original PDF (min 2 characters)..."
                className={cn(
                  'flex-1 rounded-lg border px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none',
                  isDark
                    ? 'border-slate-700 bg-slate-900 text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-800 focus:bg-white'
                )}
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">
                {searchQuery.trim().length < 2
                  ? 'Type to search'
                  : searchMatchingPages.length === 0
                    ? '0 pages matched'
                    : `Match ${searchMatchIdx + 1}/${searchMatchingPages.length} (p. ${searchMatchingPages[searchMatchIdx]})`}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={searchMatchingPages.length === 0}
                onClick={() => jumpSearchMatch(-1)}
              >
                Prev
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={searchMatchingPages.length === 0}
                onClick={() => jumpSearchMatch(1)}
              >
                Next
              </Button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false)
                  setSearchQuery('')
                }}
                aria-label="Close search"
                className="rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Inline Listen Audio Bar (Merged Listening Mode inside Read Mode) */}
      {listenOpen && (
        <InlineListenBar
          book={activeBook}
          currentPageNum={currentPageNum}
          theme={settings.theme}
          onClose={() => setListenOpen(false)}
        />
      )}

      {/* Main Split Workspace: Original PDF Hero + Right AI Panel */}
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        {/* PDF Hero Canvas */}
        <div
          className={cn(
            'flex min-h-0 flex-col rounded-xl border shadow-soft overflow-hidden transition-colors',
            focusMode ? 'lg:col-span-12' : 'lg:col-span-8',
            SURFACE_THEMES[settings.theme]
          )}
        >
          <PdfDocumentViewer
            ref={pdfViewerRef}
            book={activeBook}
            currentPage={currentPageNum}
            zoomMode={zoomMode}
            customScale={customScale}
            theme={settings.theme}
            allowOfflineCache={settings.allowOfflineBookCache}
            searchQuery={searchQuery}
            activeHighlight={
              selectedWord
                ? { pageNumber: selectedWord.pageNumber, rect: selectedWord.highlightRect }
                : null
            }
            savedWordsLower={savedWordsLower}
            recentWordsLower={recentWordsLower}
            highlightMode={settings.highlightMode}
            difficultyThreshold={settings.difficultyThreshold}
            hoverDictionary={settings.hoverDictionary}
            onPageChange={handleScrollProgressPageChange}
            onTotalPagesDetected={setDetectedTotalPages}
            onScaleComputed={setEffectiveScale}
            onSearchMatchesChange={handleSearchMatchesChange}
            onWordInteract={handleWordInteract}
            onTextSelection={handleTextSelection}
            onClearSelection={() => {
              setSelectedWord(null)
              setSelectedSnippet(null)
            }}
            onGoToLibrary={() => navigate('/library')}
          />

          {/* Bottom Bar: Progress + Reading Time Left + Words Saved This Session */}
          <div
            className={cn(
              'border-t px-4 py-2 transition-colors',
              isDark
                ? 'border-slate-800 bg-[#161922] text-slate-200'
                : 'border-slate-200/80 bg-white/95 text-slate-800'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                <div
                  className={cn(
                    'h-1.5 flex-1 max-w-xs overflow-hidden rounded-full',
                    isDark ? 'bg-slate-800' : 'bg-slate-100'
                  )}
                >
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${activeBook.progressPercent}%` }}
                  />
                </div>
                <span className="text-xs font-medium whitespace-nowrap">
                  {activeBook.progressPercent}% • Page {currentPageNum} of {totalPages}
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>~{minutesLeft} min left</span>
                <span aria-hidden="true">•</span>
                <span className="font-medium text-indigo-600">
                  {sessionWordsSaved} {sessionWordsSaved === 1 ? 'word' : 'words'} saved this session
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop Right AI Panel (Hidden cleanly in Focus Mode) */}
        {!focusMode && (
          <div
            className={cn(
              'hidden lg:flex lg:col-span-4 min-h-0 flex-col rounded-xl border shadow-soft overflow-hidden transition-colors',
              isDark ? 'border-slate-800 bg-[#161922]' : 'border-slate-200/90 bg-white'
            )}
          >
            {panelContent}
          </div>
        )}
      </div>

      {/* Mobile Bottom Sheet Trigger Bar (< lg) */}
      {!focusMode && (
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className={cn(
              'flex w-full items-center justify-between rounded-xl border px-4 py-3 shadow-soft transition',
              isDark
                ? 'border-slate-700 bg-[#161922] text-slate-100'
                : 'border-slate-200 bg-white text-slate-900'
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-semibold truncate">
                {dictEntry
                  ? `AI Dictionary: ${dictEntry.word}`
                  : 'AI Dictionary & Tutor (Page actions, meanings)'}
              </span>
            </div>
            <ChevronUp className="h-4 w-4 shrink-0 text-indigo-600" />
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Drawer */}
      {mobileSheetOpen && !focusMode && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileSheetOpen(false)}
          />
          <div
            role="dialog"
            aria-label="AI Assistant Panel"
            className={cn(
              'absolute inset-x-0 bottom-0 flex h-[78vh] flex-col rounded-t-2xl border-t shadow-popover overflow-hidden',
              isDark ? 'border-slate-700 bg-[#161922] text-slate-100' : 'border-slate-200 bg-white'
            )}
          >
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200/40">
              <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-300/80" />
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close AI panel"
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {panelContent}
          </div>
        </div>
      )}

      {/* Floating Labeled AI Quick-Actions Pill on Multi-Word / Code Text Selection */}
      {selectedSnippet && (
        <div
          style={{
            top: selectedSnippet.popupRect.top,
            left: selectedSnippet.popupRect.left,
          }}
          className={cn(
            'fixed z-50 flex items-center gap-1 rounded-xl border p-1 shadow-popover animate-in fade-in duration-150',
            isDark
              ? 'border-slate-700 bg-[#1E2230] text-slate-100'
              : 'border-slate-200 bg-white text-slate-800'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() =>
              handleQuickTutorAction(
                selectedSnippet.isCodeLike
                  ? `Explain this selected code step by step:\n\n${selectedSnippet.text}`
                  : `Explain this selected passage clearly:\n\n"${selectedSnippet.text}"`,
                selectedSnippet.text
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Explain selection
          </button>
          <button
            type="button"
            onClick={() =>
              handleQuickTutorAction(
                `Translate this passage into ${settings.nativeLanguage}:\n\n"${selectedSnippet.text}"`,
                selectedSnippet.text
              )
            }
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
              isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
            )}
          >
            Translate
          </button>
          <button
            type="button"
            onClick={() =>
              handleQuickTutorAction(
                `Summarize this passage in 3 short bullet points:\n\n"${selectedSnippet.text}"`,
                selectedSnippet.text
              )
            }
            className={cn(
              'rounded-lg px-2.5 py-1.5 text-xs font-medium transition',
              isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-100'
            )}
          >
            Summarize
          </button>
          <button
            type="button"
            onClick={() => setSelectedSnippet(null)}
            aria-label="Dismiss selection actions"
            className="rounded-lg p-1.5 text-slate-400 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Compact Floating Word Dictionary Popup (Also populates Right AI Dictionary Panel) */}
      {selectedWord && (
        <div
          style={{
            top: selectedWord.popupRect.top,
            left: selectedWord.popupRect.left,
            width: 340,
          }}
          className={cn(
            'fixed z-50 rounded-xl border p-4 shadow-popover animate-in fade-in duration-150',
            isDark
              ? 'border-slate-700 bg-[#1B1F2B] text-slate-100'
              : 'border-slate-200 bg-white text-slate-900'
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setSelectedWord(null)}
            aria-label="Close word popup"
            className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          {dictLoading ? (
            <div className="space-y-2.5 py-1 pr-4 animate-pulse">
              <div className="h-5 w-32 rounded bg-slate-300/40" />
              <div className="h-3.5 w-full rounded bg-slate-300/30" />
              <div className="h-8 w-full rounded-lg bg-indigo-500/20" />
            </div>
          ) : dictError ? (
            <div className="space-y-3 pr-4">
              <div className="flex items-start gap-2 text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="text-xs leading-relaxed">{dictError}</p>
              </div>
              <Button size="sm" variant="outline" onClick={handleRetryLookup} className="w-full">
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : (
            dictEntry && (
              <div className="space-y-2.5 pr-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-bold">{dictEntry.word}</span>
                  <span className="text-xs text-slate-400">{dictEntry.phonetic}</span>
                  <button
                    type="button"
                    onClick={() => speakWord(dictEntry.word)}
                    disabled={!speechSupported}
                    aria-label="Pronounce word"
                    className="rounded p-1 text-indigo-600 hover:bg-indigo-500/10 disabled:opacity-40"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="text-xs leading-relaxed opacity-90">
                  {dictEntry.simpleExplanation || dictEntry.englishMeaning}
                </p>

                <div className="rounded-lg border border-indigo-200/50 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium font-devanagari">
                  <span className="font-semibold text-indigo-600">
                    {dictEntry.nativeLanguage}:
                  </span>{' '}
                  {dictEntry.nativeTranslation}
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700"
                    disabled={savingWord || alreadyInVocab || justSaved}
                    onClick={handleSaveWord}
                  >
                    {alreadyInVocab || justSaved ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Saved
                      </>
                    ) : (
                      'Save flashcard'
                    )}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      handleQuickTutorAction(
                        `Explain the word "${dictEntry.word}" in detail using this sentence from page ${selectedWord.pageNumber}: "${selectedWord.contextSentence}"`
                      )
                    }
                  >
                    Ask Tutor
                  </Button>
                </div>
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react'
import { BookCover } from '@/components/BookCover'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Input'
import { useApp } from '@/context/AppContext'
import {
  splitIntoSentences,
  tokenizeSentenceWords,
  ttsProvider,
  TTSVoiceOption,
} from '@/lib/tts'
import { cn } from '@/lib/utils'

const SPEED_OPTIONS = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]

export function ListeningModePage() {
  const {
    books,
    activeBook,
    setActiveBookId,
    updateBookProgress,
    loadSampleBook,
  } = useApp()
  const navigate = useNavigate()

  const [voices, setVoices] = useState<TTSVoiceOption[]>([])
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>('')
  const [rate, setRate] = useState<number>(1.0)
  const [repeatSentence, setRepeatSentence] = useState(false)
  const [autoContinue, setAutoContinue] = useState(true)

  const [sentenceIdx, setSentenceIdx] = useState(0)
  const [spokenWordIdx, setSpokenWordIdx] = useState<number>(-1)
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [ttsError, setTtsError] = useState<string | null>(null)

  const repeatRef = useRef(repeatSentence)
  repeatRef.current = repeatSentence
  const autoContinueRef = useRef(autoContinue)
  autoContinueRef.current = autoContinue
  const rateRef = useRef(rate)
  rateRef.current = rate
  const voiceRef = useRef(selectedVoiceId)
  voiceRef.current = selectedVoiceId

  const currentPageNum = activeBook?.currentPage || 1
  const currentPage = useMemo(() => {
    if (!activeBook) return null
    return (
      activeBook.pages.find((p) => p.pageNumber === currentPageNum) ||
      activeBook.pages[0] ||
      null
    )
  }, [activeBook, currentPageNum])

  const sentences = useMemo(() => {
    if (!currentPage?.text) return []
    return splitIntoSentences(currentPage.text)
  }, [currentPage])

  // Load browser Web Speech voices
  useEffect(() => {
    const loadVoices = () => {
      const list = ttsProvider.getVoices()
      setVoices(list)
      if (list.length > 0 && !selectedVoiceId) {
        setSelectedVoiceId(list[0].id)
      }
    }
    loadVoices()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices
    }
    return () => {
      ttsProvider.stop()
    }
  }, [])

  // Stop speech when leaving page or switching books
  useEffect(() => {
    ttsProvider.stop()
    setStatus('idle')
    setSentenceIdx(0)
    setSpokenWordIdx(-1)
  }, [activeBook?.id, currentPageNum])

  // Track listening time while playing
  useEffect(() => {
    if (status !== 'playing' || !activeBook) return
    const timer = window.setInterval(() => {
      void updateBookProgress(activeBook.id, currentPageNum, {
        listeningSecondsDelta: 10,
      })
    }, 10000)
    return () => window.clearInterval(timer)
  }, [status, activeBook?.id, currentPageNum])

  const speakSentenceAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= sentences.length) {
        ttsProvider.stop()
        setStatus('idle')
        setSpokenWordIdx(-1)
        return
      }
      setTtsError(null)
      setSentenceIdx(index)
      setSpokenWordIdx(0)
      setStatus('playing')

      const sentenceText = sentences[index]
      ttsProvider.speak({
        text: sentenceText,
        rate: rateRef.current,
        voiceId: voiceRef.current || undefined,
        onWordBoundary: (wordIndex) => {
          setSpokenWordIdx(wordIndex)
        },
        onEnd: () => {
          if (repeatRef.current) {
            speakSentenceAt(index)
            return
          }
          if (autoContinueRef.current && index + 1 < sentences.length) {
            speakSentenceAt(index + 1)
          } else {
            setStatus('idle')
            setSpokenWordIdx(-1)
          }
        },
        onError: (msg) => {
          setTtsError(msg)
          setStatus('idle')
        },
      })
    },
    [sentences]
  )

  const handlePlay = () => {
    if (sentences.length === 0) return
    if (status === 'paused') {
      ttsProvider.resume()
      setStatus('playing')
      return
    }
    speakSentenceAt(sentenceIdx)
  }

  const handlePause = () => {
    if (status !== 'playing') return
    ttsProvider.pause()
    setStatus('paused')
  }

  const handleStop = () => {
    ttsProvider.stop()
    setStatus('idle')
    setSpokenWordIdx(-1)
  }

  // Space to Play/Pause and Escape to stop playback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const isFormControl =
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        Boolean(target?.isContentEditable)

      if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey && !isFormControl) {
        e.preventDefault()
        if (status === 'playing') {
          ttsProvider.pause()
          setStatus('paused')
        } else if (status === 'paused') {
          ttsProvider.resume()
          setStatus('playing')
        } else if (sentences.length > 0) {
          speakSentenceAt(sentenceIdx)
        }
        return
      }

      if (e.key === 'Escape' && status !== 'idle') {
        ttsProvider.stop()
        setStatus('idle')
        setSpokenWordIdx(-1)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [status, sentenceIdx, sentences.length, speakSentenceAt])

  const handlePrevSentence = () => {
    const prev = Math.max(0, sentenceIdx - 1)
    if (status === 'playing') {
      speakSentenceAt(prev)
    } else {
      ttsProvider.stop()
      setStatus('idle')
      setSentenceIdx(prev)
      setSpokenWordIdx(-1)
    }
  }

  const handleNextSentence = () => {
    const next = Math.min(sentences.length - 1, sentenceIdx + 1)
    if (status === 'playing') {
      speakSentenceAt(next)
    } else {
      ttsProvider.stop()
      setStatus('idle')
      setSentenceIdx(next)
      setSpokenWordIdx(-1)
    }
  }

  const handleSpeedChange = (newRate: number) => {
    setRate(newRate)
    rateRef.current = newRate
    if (status === 'playing') {
      speakSentenceAt(sentenceIdx)
    }
  }

  const changePage = (pageNum: number) => {
    if (!activeBook) return
    ttsProvider.stop()
    setStatus('idle')
    setSentenceIdx(0)
    setSpokenWordIdx(-1)
    void updateBookProgress(activeBook.id, Math.max(1, Math.min(activeBook.totalPages, pageNum)))
  }

  if (!activeBook) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
              <Headphones className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              AI Audiobook Listening Mode
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Upload an English PDF book or load the sample book to listen with synchronized
              sentence and word-by-word highlighting.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => navigate('/library')}>
                <Upload className="h-4 w-4" />
                Upload PDF Book
              </Button>
              <Button variant="outline" onClick={() => void loadSampleBook()}>
                <Sparkles className="h-4 w-4 text-purple-600" />
                Load Sample Book
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const audioProgressPct =
    sentences.length > 0 ? Math.round(((sentenceIdx + 1) / sentences.length) * 100) : 0

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header & Book Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Listening Mode</h1>
          <p className="text-sm text-slate-500">
            Audiobook playback with synchronized sentence and word highlighting.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {books.length > 1 && (
            <select
              value={activeBook.id}
              onChange={(e) => setActiveBookId(e.target.value)}
              className="max-w-[220px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" onClick={() => navigate('/read')}>
            <BookOpen className="h-4 w-4" />
            Switch to Read Mode
          </Button>
        </div>
      </div>

      {!ttsProvider.isSupported() && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Web Speech API is unavailable in this browser environment. Try Chrome, Edge, or Safari.
        </div>
      )}

      {ttsError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {ttsError}
        </div>
      )}

      {/* Audiobook Player Controls Card */}
      <Card className="border-indigo-100 shadow-card">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <BookCover book={activeBook} className="h-20 w-14 shrink-0" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="purple">Audiobook Sync</Badge>
                  <Badge variant="secondary">
                    Page {currentPageNum} of {activeBook.totalPages} ({activeBook.progressPercent}%)
                  </Badge>
                </div>
                <h2 className="mt-1.5 text-lg font-bold text-slate-900">{activeBook.title}</h2>
                <p className="text-xs text-slate-500">
                  {activeBook.author} • Sentence {Math.min(sentenceIdx + 1, sentences.length)} of{' '}
                  {sentences.length}
                </p>
              </div>
            </div>

            {/* Page Navigation */}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPageNum <= 1}
                onClick={() => changePage(currentPageNum - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev Page
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPageNum >= activeBook.totalPages}
                onClick={() => changePage(currentPageNum + 1)}
              >
                Next Page
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Audio Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Page Audio Progress</span>
              <span>{audioProgressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 transition-all duration-200"
                style={{ width: `${audioProgressPct}%` }}
              />
            </div>
          </div>

          {/* Primary Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevSentence}
                disabled={sentenceIdx <= 0}
                title="Previous sentence"
              >
                <SkipBack className="h-4 w-4" />
              </Button>

              {status === 'playing' ? (
                <Button size="lg" onClick={handlePause} className="px-6">
                  <Pause className="h-4 w-4" />
                  Pause
                </Button>
              ) : (
                <Button size="lg" onClick={handlePlay} className="px-6">
                  <Play className="h-4 w-4" />
                  {status === 'paused' ? 'Resume' : 'Play'}
                </Button>
              )}

              <Button
                variant="outline"
                size="icon"
                onClick={handleStop}
                disabled={status === 'idle'}
                title="Stop playback"
              >
                <Square className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={handleNextSentence}
                disabled={sentenceIdx >= sentences.length - 1}
                title="Next sentence"
              >
                <SkipForward className="h-4 w-4" />
              </Button>

              <span className="hidden xl:inline-flex items-center gap-1.5 pl-2 text-[11px] text-slate-400">
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-semibold text-slate-500">
                  Space
                </kbd>
                Play / Pause
              </span>
            </div>

            {/* Playback Speed & Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    onClick={() => handleSpeedChange(spd)}
                    className={cn(
                      'rounded-md px-2 py-1 text-xs font-semibold transition',
                      rate === spd
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    )}
                  >
                    {spd}x
                  </button>
                ))}
              </div>

              <Button
                variant={repeatSentence ? 'accent' : 'outline'}
                size="sm"
                onClick={() => setRepeatSentence((r) => !r)}
                title="Repeat current sentence"
              >
                <Repeat className="h-3.5 w-3.5" />
                Repeat
              </Button>

              <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoContinue}
                  onChange={(e) => setAutoContinue(e.target.checked)}
                  className="rounded accent-indigo-600"
                />
                Auto-continue
              </label>
            </div>
          </div>

          {/* Voice Selector */}
          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Volume2 className="h-4 w-4 text-indigo-600" />
              <span>Voice:</span>
            </div>
            <select
              value={selectedVoiceId}
              onChange={(e) => {
                setSelectedVoiceId(e.target.value)
                voiceRef.current = e.target.value
                if (status === 'playing') speakSentenceAt(sentenceIdx)
              }}
              className="max-w-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {voices.length === 0 ? (
                <option value="">System Default English Voice</option>
              ) : (
                voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))
              )}
            </select>
            <span className="text-[11px] text-slate-400">
              Tip: Click any sentence below to start listening from that line.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Synchronized Transcript Surface */}
      <Card>
        <CardContent className="p-6 sm:p-10 font-serif text-lg leading-[1.9] text-slate-800 space-y-4">
          {sentences.length === 0 ? (
            <p className="text-sm text-slate-500 font-sans">
              No readable text found on this page.
            </p>
          ) : (
            <div className="space-y-3">
              {sentences.map((sentence, sIdx) => {
                const isActiveSentence = sIdx === sentenceIdx
                const words = tokenizeSentenceWords(sentence)

                return (
                  <p
                    key={sIdx}
                    onClick={() => speakSentenceAt(sIdx)}
                    className={cn(
                      'cursor-pointer px-3 py-1.5 transition-colors rounded-lg hover:bg-slate-50',
                      isActiveSentence && 'sentence-active'
                    )}
                  >
                    {words.map((w, wIdx) => {
                      const isSpoken =
                        isActiveSentence && status !== 'idle' && wIdx === spokenWordIdx
                      return (
                        <span key={wIdx}>
                          <span
                            className={cn(
                              'transition-colors duration-100',
                              isSpoken && 'word-token-spoken font-sans text-[0.95em]'
                            )}
                          >
                            {w.word}
                          </span>{' '}
                        </span>
                      )
                    })}
                  </p>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

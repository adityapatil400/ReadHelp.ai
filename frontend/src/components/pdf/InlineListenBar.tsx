import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react'
import { useApp } from '@/context/AppContext'
import { splitIntoSentences, tokenizeSentenceWords, ttsProvider } from '@/lib/tts'
import { cn } from '@/lib/utils'
import { Book, ReadingTheme } from '@/types'

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5]

interface InlineListenBarProps {
  book: Book
  currentPageNum: number
  theme: ReadingTheme
  onClose: () => void
}

export const InlineListenBar: React.FC<InlineListenBarProps> = ({
  book,
  currentPageNum,
  theme,
  onClose,
}) => {
  const { settings, updateBookProgress } = useApp()
  const [rate, setRate] = useState<number>(1.0)
  const [repeatSentence, setRepeatSentence] = useState(false)
  const [sentenceIdx, setSentenceIdx] = useState(0)
  const [spokenWordIdx, setSpokenWordIdx] = useState(-1)
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused'>('idle')
  const [ttsError, setTtsError] = useState<string | null>(null)

  const rateRef = useRef(rate)
  rateRef.current = rate
  const repeatRef = useRef(repeatSentence)
  repeatRef.current = repeatSentence

  const isDark = theme === 'dark' || theme === 'slate'

  const currentPage = useMemo(() => {
    return book.pages.find((p) => p.pageNumber === currentPageNum) || book.pages[0] || null
  }, [book.pages, currentPageNum])

  const sentences = useMemo(() => {
    if (!currentPage?.text) return []
    return splitIntoSentences(currentPage.text)
  }, [currentPage])

  // Stop speech cleanly on page/book switch or close
  useEffect(() => {
    ttsProvider.stop()
    setStatus('idle')
    setSentenceIdx(0)
    setSpokenWordIdx(-1)
  }, [book.id, currentPageNum])

  useEffect(() => {
    return () => {
      ttsProvider.stop()
    }
  }, [])

  // Track listening progress while playing
  useEffect(() => {
    if (status !== 'playing') return
    const timer = window.setInterval(() => {
      void updateBookProgress(book.id, currentPageNum, { listeningSecondsDelta: 10 })
    }, 10000)
    return () => window.clearInterval(timer)
  }, [status, book.id, currentPageNum, updateBookProgress])

  const speakSentenceAt = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= sentences.length) {
        ttsProvider.stop()
        setStatus('idle')
        setSpokenWordIdx(-1)
        return
      }
      setTtsError(null)
      setSentenceIdx(idx)
      setSpokenWordIdx(0)
      setStatus('playing')

      ttsProvider.speak({
        text: sentences[idx],
        rate: rateRef.current,
        voiceId: settings.ttsVoiceUri || undefined,
        onWordBoundary: (wordIdx) => setSpokenWordIdx(wordIdx),
        onEnd: () => {
          if (repeatRef.current) {
            speakSentenceAt(idx)
            return
          }
          if (idx + 1 < sentences.length) {
            speakSentenceAt(idx + 1)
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
    [sentences, settings.ttsVoiceUri]
  )

  const handlePlayPause = () => {
    if (!ttsProvider.isSupported()) {
      setTtsError('Browser speech synthesis is unavailable.')
      return
    }
    if (status === 'playing') {
      ttsProvider.pause()
      setStatus('paused')
      return
    }
    if (status === 'paused') {
      ttsProvider.resume()
      setStatus('playing')
      return
    }
    speakSentenceAt(sentenceIdx)
  }

  const handleStop = () => {
    ttsProvider.stop()
    setStatus('idle')
    setSpokenWordIdx(-1)
  }

  const currentSentenceWords = useMemo(() => {
    const s = sentences[sentenceIdx] || ''
    return tokenizeSentenceWords(s)
  }, [sentences, sentenceIdx])

  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-xl border px-3.5 py-2.5 shadow-soft',
        isDark
          ? 'border-slate-800 bg-[#171A23] text-slate-200'
          : 'border-indigo-100 bg-indigo-50/50 text-slate-800'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Volume2 className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold">
              Listen — Page {currentPageNum}{' '}
              <span className="font-normal text-slate-400">
                (Sentence {Math.min(sentenceIdx + 1, Math.max(1, sentences.length))}/
                {Math.max(1, sentences.length)})
              </span>
            </p>
          </div>
        </div>

        {/* Audio Transport Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={sentenceIdx <= 0 || sentences.length === 0}
            onClick={() => speakSentenceAt(sentenceIdx - 1)}
            aria-label="Previous sentence"
            className="rounded-lg p-1.5 hover:bg-indigo-500/15 disabled:opacity-40"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={sentences.length === 0}
            onClick={handlePlayPause}
            aria-label={status === 'playing' ? 'Pause audio' : 'Play audio'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
          >
            {status === 'playing' ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {status === 'paused' ? 'Resume' : 'Play'}
              </>
            )}
          </button>

          <button
            type="button"
            disabled={status === 'idle'}
            onClick={handleStop}
            aria-label="Stop audio"
            className="rounded-lg p-1.5 hover:bg-indigo-500/15 disabled:opacity-40"
          >
            <Square className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={sentenceIdx + 1 >= sentences.length}
            onClick={() => speakSentenceAt(sentenceIdx + 1)}
            aria-label="Next sentence"
            className="rounded-lg p-1.5 hover:bg-indigo-500/15 disabled:opacity-40"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <div className="ml-1 flex items-center rounded-lg border border-slate-200/70 bg-white/80 dark:bg-slate-800 p-0.5 text-[11px]">
            {SPEED_OPTIONS.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setRate(sp)}
                className={cn(
                  'rounded px-1.5 py-0.5 font-medium transition',
                  rate === sp ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
                )}
              >
                {sp}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRepeatSentence((r) => !r)}
            aria-label="Repeat current sentence"
            title="Repeat sentence"
            className={cn(
              'rounded-lg p-1.5 transition',
              repeatSentence
                ? 'bg-indigo-600 text-white'
                : 'text-slate-500 hover:bg-indigo-500/15'
            )}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              handleStop()
              onClose()
            }}
            aria-label="Close audio bar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Synchronized Word-by-Word Spoken Caption */}
      {sentences.length > 0 && (
        <p
          className={cn(
            'rounded-lg px-2.5 py-1.5 text-xs leading-relaxed line-clamp-2',
            isDark ? 'bg-slate-900/60 text-slate-300' : 'bg-white/90 text-slate-700'
          )}
        >
          {currentSentenceWords.map((w, idx) => (
            <span
              key={idx}
              className={cn(
                'mr-1 inline-block rounded px-0.5 transition-colors',
                status !== 'idle' &&
                  idx === spokenWordIdx &&
                  'bg-indigo-600 text-white font-semibold'
              )}
            >
              {w.word}
            </span>
          ))}
        </p>
      )}

      {ttsError && <p className="text-[11px] text-rose-600">{ttsError}</p>}
    </div>
  )
}

import { useState } from 'react'
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  Code2,
  Copy,
  FileText,
  HelpCircle,
  History,
  Loader2,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Input'
import { cn } from '@/lib/utils'
import {
  DictionaryEntry,
  NativeLanguage,
  ReadingTheme,
  RecentLookupItem,
} from '@/types'

interface DictionaryPanelProps {
  entry: DictionaryEntry | null
  loading: boolean
  error: string | null
  selectedWordText?: string
  selectedPageSentence?: string
  selectedSnippet?: { text: string; isCodeLike: boolean; pageNumber: number } | null
  nativeLanguage: NativeLanguage
  theme?: ReadingTheme
  serifReadingUi?: boolean
  alreadySaved: boolean
  savingWord: boolean
  speechSupported: boolean
  speaking: boolean
  bookmarks: number[]
  currentPageNum: number
  recentLookups: RecentLookupItem[]
  onRetry: () => void
  onDismissError?: () => void
  onSpeak: (word: string) => void
  onSaveWord: () => void
  onSelectLanguage: (lang: NativeLanguage) => void
  onGoToPage: (page: number) => void
  onQuickTutorAction: (prompt: string, contextText?: string) => void
  onSelectRecentWord: (word: string, pageNumber: number) => void
}

function DictionarySkeleton({ isDark }: { isDark: boolean }) {
  const pulse = isDark ? 'bg-slate-800' : 'bg-slate-200'
  const soft = isDark ? 'bg-slate-800/60' : 'bg-slate-100'
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className={cn('h-6 w-36 rounded-lg', pulse)} />
          <div className={cn('h-3.5 w-28 rounded', soft)} />
        </div>
        <div className="h-5 w-20 rounded-full bg-indigo-500/20" />
      </div>
      <div className={cn('rounded-xl p-3 space-y-2', soft)}>
        <div className={cn('h-3 w-28 rounded', pulse)} />
        <div className={cn('h-4 w-full rounded', soft)} />
      </div>
      <div className="space-y-2">
        <div className={cn('h-3 w-24 rounded', pulse)} />
        <div className={cn('h-4 w-full rounded', soft)} />
        <div className={cn('h-4 w-4/5 rounded', soft)} />
      </div>
      <div className="h-9 w-full rounded-lg bg-indigo-500/20" />
    </div>
  )
}

export function DictionaryPanel({
  entry,
  loading,
  error,
  selectedWordText,
  selectedPageSentence,
  selectedSnippet,
  nativeLanguage,
  theme = 'light',
  serifReadingUi = false,
  alreadySaved,
  savingWord,
  speechSupported,
  speaking,
  bookmarks,
  currentPageNum,
  recentLookups,
  onRetry,
  onDismissError,
  onSpeak,
  onSaveWord,
  onSelectLanguage,
  onGoToPage,
  onQuickTutorAction,
  onSelectRecentWord,
}: DictionaryPanelProps) {
  const [copied, setCopied] = useState(false)
  const isDark = theme === 'dark' || theme === 'slate'

  const handleCopyMeaning = async () => {
    if (!entry) return
    const lines = [
      `${entry.word} (${entry.phonetic}) — ${entry.partOfSpeech} [${entry.difficultyLevel}]`,
      `English: ${entry.englishMeaning}`,
      entry.simpleExplanation ? `Simple English: ${entry.simpleExplanation}` : '',
      entry.contextualMeaning ? `In Context: ${entry.contextualMeaning}` : '',
      entry.marathiMeaning ? `Marathi: ${entry.marathiMeaning}` : '',
      entry.hindiMeaning ? `Hindi: ${entry.hindiMeaning}` : '',
      entry.exampleSentence ? `Example: "${entry.exampleSentence}"` : '',
    ]
      .filter(Boolean)
      .join('\n')

    await navigator.clipboard.writeText(lines)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const difficultyVariant =
    entry?.difficultyLevel === 'Beginner'
      ? 'emerald'
      : entry?.difficultyLevel === 'Advanced'
        ? 'purple'
        : 'indigo'

  const showHindiFirst = nativeLanguage === 'Hindi'
  const pageExample = selectedPageSentence || entry?.exampleSentence || ''

  const marathiCard = entry?.marathiMeaning ? (
    <div
      key="marathi"
      className={cn(
        'rounded-xl border p-3 space-y-1',
        nativeLanguage === 'Marathi'
          ? isDark
            ? 'border-indigo-500/40 bg-indigo-500/10'
            : 'border-indigo-200 bg-indigo-50/70'
          : isDark
            ? 'border-slate-800 bg-slate-800/50'
            : 'border-slate-200/80 bg-slate-50/70'
      )}
    >
      <p
        className={cn(
          'text-[11px] font-semibold uppercase tracking-wider',
          isDark ? 'text-indigo-300' : 'text-indigo-700'
        )}
      >
        Marathi Meaning
      </p>
      <p
        className={cn(
          'font-devanagari text-sm font-semibold leading-relaxed',
          isDark ? 'text-slate-100' : 'text-slate-900'
        )}
      >
        {entry.marathiMeaning}
      </p>
    </div>
  ) : null

  const hindiCard = entry?.hindiMeaning ? (
    <div
      key="hindi"
      className={cn(
        'rounded-xl border p-3 space-y-1',
        nativeLanguage === 'Hindi'
          ? isDark
            ? 'border-indigo-500/40 bg-indigo-500/10'
            : 'border-indigo-200 bg-indigo-50/70'
          : isDark
            ? 'border-slate-800 bg-slate-800/50'
            : 'border-slate-200/80 bg-slate-50/70'
      )}
    >
      <p
        className={cn(
          'text-[11px] font-semibold uppercase tracking-wider',
          isDark ? 'text-purple-300' : 'text-purple-700'
        )}
      >
        Hindi Meaning
      </p>
      <p
        className={cn(
          'font-devanagari text-sm font-semibold leading-relaxed',
          isDark ? 'text-slate-100' : 'text-slate-900'
        )}
      >
        {entry.hindiMeaning}
      </p>
    </div>
  ) : null

  return (
    <div className="p-4 space-y-4">
      {/* Single Language Selector (Removed duplicate from toolbar) */}
      <div
        className={cn(
          'flex items-center justify-between rounded-xl border px-3 py-2',
          isDark
            ? 'border-slate-800 bg-slate-800/60'
            : 'border-slate-200/80 bg-slate-50/80'
        )}
      >
        <span className={cn('text-xs font-medium', isDark ? 'text-slate-300' : 'text-slate-600')}>
          Translation Language
        </span>
        <div className="flex items-center gap-1">
          {(['Marathi', 'Hindi', 'English'] as NativeLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => onSelectLanguage(lang)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-[11px] font-semibold transition',
                nativeLanguage === lang
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-700 hover:text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
              )}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* Text / Code Selection Action Card */}
      {selectedSnippet && (
        <div
          className={cn(
            'rounded-xl border p-3.5 space-y-2.5',
            isDark
              ? 'border-indigo-500/40 bg-indigo-500/10'
              : 'border-indigo-200 bg-indigo-50/60'
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                'text-[11px] font-semibold uppercase tracking-wider',
                isDark ? 'text-indigo-300' : 'text-indigo-700'
              )}
            >
              {selectedSnippet.isCodeLike ? 'Selected Code / Technical Snippet' : 'Selected Text'} (p.{' '}
              {selectedSnippet.pageNumber})
            </span>
          </div>
          <p
            className={cn(
              'line-clamp-3 rounded-lg border px-2.5 py-1.5 text-xs leading-relaxed',
              selectedSnippet.isCodeLike ? 'font-mono' : '',
              isDark
                ? 'border-slate-700 bg-slate-900/70 text-slate-200'
                : 'border-indigo-100 bg-white text-slate-700'
            )}
          >
            {selectedSnippet.text}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              className="flex-1"
              onClick={() =>
                onQuickTutorAction(
                  selectedSnippet.isCodeLike
                    ? `Explain this code snippet clearly step by step:\n\n${selectedSnippet.text}`
                    : `Explain this selected passage in simple English:\n\n"${selectedSnippet.text}"`,
                  selectedSnippet.text
                )
              }
            >
              <Sparkles className="h-3.5 w-3.5" />
              Explain selection
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onQuickTutorAction(
                  `Translate this selected passage into ${nativeLanguage}:\n\n"${selectedSnippet.text}"`,
                  selectedSnippet.text
                )
              }
            >
              Translate
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <DictionarySkeleton isDark={isDark} />
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50/90 p-4 space-y-3 text-rose-900">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                AI Dictionary Unavailable{selectedWordText ? ` for “${selectedWordText}”` : ''}
              </p>
              <p className="text-xs leading-relaxed text-rose-700">{error}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={onRetry} className="flex-1 bg-white">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
            {onDismissError && (
              <Button size="sm" variant="ghost" onClick={onDismissError}>
                Dismiss
              </Button>
            )}
          </div>
        </div>
      ) : !entry ? (
        /* AI PANEL EMPTY STATE: Suggested Quick Actions + Recent Lookups */
        <div className="space-y-5">
          <div
            className={cn(
              'rounded-xl border p-4 space-y-3',
              isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/80 bg-slate-50/60'
            )}
          >
            <div>
              <p
                className={cn(
                  'text-sm font-semibold',
                  isDark ? 'text-slate-100' : 'text-slate-900'
                )}
              >
                Click any word or select text on Page {currentPageNum}
              </p>
              <p className={cn('mt-1 text-xs leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-500')}>
                Get instant English, Marathi &amp; Hindi meanings, or start with a quick page action:
              </p>
            </div>

            <div className="grid gap-2">
              <button
                type="button"
                onClick={() =>
                  onQuickTutorAction(`Summarize page ${currentPageNum} in clear bullet points.`)
                }
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition',
                  isDark
                    ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-indigo-500/60 hover:bg-indigo-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                )}
              >
                <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                Summarize this page
              </button>

              <button
                type="button"
                onClick={() =>
                  onQuickTutorAction(
                    `Explain the code or technical concepts on page ${currentPageNum} step by step.`
                  )
                }
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition',
                  isDark
                    ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-indigo-500/60 hover:bg-indigo-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                )}
              >
                <Code2 className="h-4 w-4 shrink-0 text-indigo-600" />
                Explain the code on this page
              </button>

              <button
                type="button"
                onClick={() =>
                  onQuickTutorAction(
                    `Quiz me with 3 short comprehension questions based on page ${currentPageNum}.`
                  )
                }
                className={cn(
                  'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition',
                  isDark
                    ? 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-indigo-500/60 hover:bg-indigo-500/10'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700'
                )}
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-indigo-600" />
                Quiz me
              </button>
            </div>
          </div>

          {/* Recent Lookups List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider',
                  isDark ? 'text-slate-400' : 'text-slate-500'
                )}
              >
                <History className="h-3.5 w-3.5" />
                Recent Lookups
              </span>
              {recentLookups.length > 0 && (
                <span className="text-[11px] text-slate-400">{recentLookups.length} words</span>
              )}
            </div>

            {recentLookups.length === 0 ? (
              <p
                className={cn(
                  'rounded-xl border border-dashed px-3.5 py-4 text-center text-xs',
                  isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-500'
                )}
              >
                Words you look up while reading will appear here for quick revision.
              </p>
            ) : (
              <div className="space-y-2">
                {recentLookups.slice(0, 6).map((item) => (
                  <button
                    key={item.word}
                    type="button"
                    onClick={() => onSelectRecentWord(item.word, item.pageNumber)}
                    className={cn(
                      'flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition',
                      isDark
                        ? 'border-slate-800 bg-slate-900/60 hover:border-indigo-500/50'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-indigo-50/30'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'text-xs font-bold',
                            isDark ? 'text-slate-100' : 'text-slate-900'
                          )}
                        >
                          {item.word}
                        </span>
                        <span className="text-[10px] text-slate-400">{item.partOfSpeech}</span>
                      </div>
                      <p
                        className={cn(
                          'mt-0.5 line-clamp-1 text-[11px]',
                          isDark ? 'text-slate-400' : 'text-slate-600'
                        )}
                      >
                        {nativeLanguage === 'Hindi' && item.hindiMeaning
                          ? item.hindiMeaning
                          : item.marathiMeaning || item.shortMeaning}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium',
                        isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      p. {item.pageNumber}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* WORD SELECTED CARD */
        <div className="space-y-4">
          <div
            className={cn(
              'flex items-start justify-between gap-2 border-b pb-3',
              isDark ? 'border-slate-800' : 'border-slate-100'
            )}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className={cn(
                    'text-xl font-bold break-words',
                    isDark ? 'text-white' : 'text-slate-900'
                  )}
                >
                  {entry.word}
                </h3>
                <Badge variant="secondary" className="text-[10px] capitalize">
                  {entry.partOfSpeech}
                </Badge>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <span className={cn('text-xs font-mono', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  {entry.phonetic}
                </span>
                <button
                  type="button"
                  onClick={() => onSpeak(entry.word)}
                  disabled={!speechSupported}
                  aria-label="Listen to pronunciation"
                  title={
                    speechSupported
                      ? 'Listen to pronunciation'
                      : 'Speech synthesis unsupported in this browser'
                  }
                  className={cn(
                    'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition',
                    speechSupported
                      ? speaking
                        ? 'bg-indigo-600 text-white'
                        : isDark
                          ? 'bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30'
                          : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  )}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Audio
                </button>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <Badge variant={difficultyVariant}>{entry.difficultyLevel}</Badge>
              {entry.isProperNounOrTechnical && (
                <Badge variant="secondary" className="text-[10px]">
                  Context Term
                </Badge>
              )}
            </div>
          </div>

          {/* ENGLISH MEANING */}
          <div className={cn('space-y-2', serifReadingUi && 'font-serif')}>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                English Meaning
              </p>
              <p
                className={cn(
                  'mt-0.5 text-sm leading-relaxed',
                  isDark ? 'text-slate-200' : 'text-slate-800'
                )}
              >
                {entry.englishMeaning}
              </p>
            </div>
            {entry.simpleExplanation && (
              <div
                className={cn(
                  'rounded-xl border px-3 py-2',
                  isDark ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200/70 bg-slate-50'
                )}
              >
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Simple Explanation
                </p>
                <p
                  className={cn(
                    'mt-0.5 text-xs leading-relaxed',
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  )}
                >
                  {entry.simpleExplanation}
                </p>
              </div>
            )}
          </div>

          {/* MARATHI & HINDI MEANINGS */}
          <div className="space-y-2.5">
            {showHindiFirst ? (
              <>
                {hindiCard}
                {marathiCard}
              </>
            ) : (
              <>
                {marathiCard}
                {hindiCard}
              </>
            )}
          </div>

          {/* EXAMPLE SENTENCE FROM THE PAGE */}
          {(pageExample || entry.contextualMeaning) && (
            <div
              className={cn(
                'rounded-xl border p-3 space-y-1.5',
                isDark
                  ? 'border-slate-800 bg-slate-800/40'
                  : 'border-slate-200/80 bg-slate-50/80'
              )}
            >
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <BookOpen className="h-3 w-3 text-indigo-500" />
                Example from Page {currentPageNum}
              </p>
              {pageExample && (
                <p
                  className={cn(
                    'text-xs italic leading-relaxed',
                    serifReadingUi && 'font-serif text-[13px]',
                    isDark ? 'text-slate-200' : 'text-slate-700'
                  )}
                >
                  “{pageExample}”
                </p>
              )}
              {entry.contextualMeaning && (
                <p className={cn('text-[11px] leading-relaxed', isDark ? 'text-slate-400' : 'text-slate-500')}>
                  {entry.contextualMeaning}
                </p>
              )}
            </div>
          )}

          {/* SYNONYMS & ANTONYMS */}
          {entry.synonyms.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Synonyms
              </p>
              <div className="flex flex-wrap gap-1.5">
                {entry.synonyms.slice(0, 5).map((syn) => (
                  <Badge key={syn} variant="secondary">
                    {syn}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* PRIMARY SAVE FLASHCARD CTA */}
          <div className="pt-1 flex items-center gap-2">
            <Button
              className="flex-1 bg-indigo-600 text-white hover:bg-indigo-700"
              disabled={savingWord || alreadySaved}
              onClick={onSaveWord}
            >
              {savingWord ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : alreadySaved ? (
                <Check className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
              {alreadySaved ? 'Saved Flashcard' : 'Save flashcard'}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => void handleCopyMeaning()}
              title="Copy word details"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      )}

      {bookmarks.length > 0 && (
        <div
          className={cn(
            'border-t pt-4 space-y-2',
            isDark ? 'border-slate-800' : 'border-slate-100'
          )}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Bookmarked Pages
          </p>
          <div className="flex flex-wrap gap-1.5">
            {bookmarks.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onGoToPage(p)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-xs font-medium transition',
                  p === currentPageNum
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                )}
              >
                Page {p}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

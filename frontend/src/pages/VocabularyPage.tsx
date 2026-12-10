import { useMemo, useState } from 'react'
import {
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCw,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, Input } from '@/components/ui/Input'
import { useApp } from '@/context/AppContext'
import { NativeLanguage } from '@/types'

export function VocabularyPage() {
  const { vocabulary, deleteWord, toggleWordMastered } = useApp()

  const [search, setSearch] = useState('')
  const [langFilter, setLangFilter] = useState<'All' | NativeLanguage>('All')
  const [statusFilter, setStatusFilter] = useState<'all' | 'learning' | 'mastered'>('all')
  const [practiceMode, setPracticeMode] = useState(false)
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return vocabulary.filter((w) => {
      if (langFilter !== 'All' && w.nativeLanguage !== langFilter) return false
      if (statusFilter === 'learning' && w.mastered) return false
      if (statusFilter === 'mastered' && !w.mastered) return false
      if (!q) return true
      return (
        w.word.toLowerCase().includes(q) ||
        w.englishMeaning.toLowerCase().includes(q) ||
        w.nativeTranslation.toLowerCase().includes(q) ||
        w.bookTitle.toLowerCase().includes(q)
      )
    })
  }, [vocabulary, search, langFilter, statusFilter])

  const speakWord = (word: string) => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(word)
      u.lang = 'en-US'
      window.speechSynthesis.speak(u)
    }
  }

  const practiceDeck = filtered.length > 0 ? filtered : vocabulary
  const safeCardIdx = practiceDeck.length > 0 ? cardIdx % practiceDeck.length : 0
  const currentCard = practiceDeck[safeCardIdx]

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Vocabulary</h1>
          <p className="text-sm text-slate-500">
            Review saved words, native translations, and practice with flashcards.
          </p>
        </div>
        {vocabulary.length > 0 && (
          <Button
            variant={practiceMode ? 'secondary' : 'default'}
            onClick={() => {
              setPracticeMode((p) => !p)
              setFlipped(false)
              setCardIdx(0)
            }}
          >
            <Layers className="h-4 w-4" />
            {practiceMode ? 'Back to Word List' : 'Flashcard Practice'}
          </Button>
        )}
      </div>

      {vocabulary.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
              <BookMarked className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">
              No saved vocabulary words yet
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Click any word while reading a book in Read Mode and press “Save Word” to build
              your personal bilingual flashcard deck.
            </p>
          </CardContent>
        </Card>
      ) : practiceMode && currentCard ? (
        /* Flashcard Practice View */
        <div className="mx-auto max-w-xl space-y-5 py-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              Card {safeCardIdx + 1} of {practiceDeck.length}
            </span>
            <Badge variant={currentCard.mastered ? 'emerald' : 'indigo'}>
              {currentCard.mastered ? 'Mastered' : 'Learning'}
            </Badge>
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[290px] cursor-pointer rounded-2xl border border-slate-200 bg-white p-8 shadow-card flex flex-col items-center justify-center text-center transition hover:border-indigo-300"
          >
            {!flipped ? (
              <div className="space-y-3">
                <Badge variant="secondary">{currentCard.partOfSpeech}</Badge>
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-3xl font-bold text-slate-900">{currentCard.word}</h2>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      speakWord(currentCard.word)
                    }}
                    className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50"
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-sm text-slate-500">{currentCard.phonetic}</p>
                <p className="pt-4 text-xs font-medium text-indigo-600 flex items-center justify-center gap-1.5">
                  <RotateCw className="h-3.5 w-3.5" />
                  Click card to reveal meaning & translation
                </p>
              </div>
            ) : (
              <div className="space-y-4 w-full max-w-md">
                <p className="text-base font-medium text-slate-800">
                  {currentCard.englishMeaning}
                </p>
                <div className="rounded-xl bg-purple-50 border border-purple-200/60 px-4 py-2.5 text-sm font-semibold text-purple-900">
                  {currentCard.nativeLanguage}: {currentCard.nativeTranslation}
                </div>
                <p className="text-sm italic text-slate-500">
                  “{currentCard.exampleSentence}”
                </p>
                <p className="text-xs text-slate-400">
                  From {currentCard.bookTitle} • Page {currentCard.pageNumber}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setFlipped(false)
                setCardIdx((i) => (i - 1 + practiceDeck.length) % practiceDeck.length)
              }}
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <Button
              variant={currentCard.mastered ? 'secondary' : 'default'}
              onClick={() => void toggleWordMastered(currentCard.id)}
            >
              <CheckCircle2 className="h-4 w-4" />
              {currentCard.mastered ? 'Mastered' : 'Mark as Mastered'}
            </Button>

            <Button
              variant="outline"
              onClick={() => {
                setFlipped(false)
                setCardIdx((i) => (i + 1) % practiceDeck.length)
              }}
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        /* Word List View */
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved words or books..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value as 'All' | NativeLanguage)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
              >
                <option value="All">All Languages</option>
                <option value="Marathi">Marathi</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'all' | 'learning' | 'mastered')
                }
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
              >
                <option value="all">All Status ({vocabulary.length})</option>
                <option value="learning">Learning</option>
                <option value="mastered">Mastered</option>
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-slate-500">
                No saved words match your filters.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((item) => (
                <Card key={item.id} className="hover:shadow-card transition-shadow">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-slate-900">{item.word}</h3>
                          <button
                            onClick={() => speakWord(item.word)}
                            className="rounded p-1 text-indigo-600 hover:bg-indigo-50"
                            title="Pronounce"
                          >
                            <Volume2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-500">
                          {item.phonetic} • {item.partOfSpeech}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Badge variant={item.mastered ? 'emerald' : 'indigo'}>
                          {item.mastered ? 'Mastered' : item.nativeLanguage}
                        </Badge>
                        <button
                          onClick={() => void toggleWordMastered(item.id)}
                          title="Toggle mastered"
                          className={`rounded-lg p-1.5 transition ${
                            item.mastered
                              ? 'text-emerald-600 bg-emerald-50'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => void deleteWord(item.id)}
                          title="Delete word"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {item.englishMeaning}
                    </p>

                    <p className="rounded-lg bg-purple-50 border border-purple-200/60 px-3 py-1.5 text-sm font-medium text-purple-900">
                      {item.nativeLanguage}: {item.nativeTranslation}
                    </p>

                    <p className="text-xs italic text-slate-500">“{item.exampleSentence}”</p>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
                      <span className="truncate max-w-[70%]">{item.bookTitle}</span>
                      <span>Page {item.pageNumber}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

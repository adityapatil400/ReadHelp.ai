import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Bot, Sparkles, Upload } from 'lucide-react'
import { AiTutorPanel } from '@/components/AiTutorPanel'
import { BookCover } from '@/components/BookCover'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'

export function AiTutorPage() {
  const { books, activeBook, setActiveBookId, loadSampleBook } = useApp()
  const navigate = useNavigate()
  const [pageFocus, setPageFocus] = useState<number>(activeBook?.currentPage || 1)

  if (books.length === 0 || !activeBook) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Bot className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-slate-900">
              AI Reading Tutor
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500">
              Upload an English PDF book first so the AI Tutor can index its pages and answer
              questions grounded in your book.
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

  const effectivePage = Math.min(activeBook.totalPages, Math.max(1, pageFocus))

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-6xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Tutor</h1>
        <p className="text-sm text-slate-500">
          Ask questions, summarize chapters, translate paragraphs, or analyze grammar from your book.
        </p>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12">
        {/* Left Context Selector */}
        <Card className="lg:col-span-4 flex flex-col justify-between">
          <CardContent className="p-5 space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Book Context
              </label>
              <select
                value={activeBook.id}
                onChange={(e) => {
                  const next = books.find((b) => b.id === e.target.value)
                  setActiveBookId(e.target.value)
                  if (next) setPageFocus(next.currentPage)
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
              >
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <BookCover book={activeBook} className="h-24 w-16 shrink-0" />
              <div className="min-w-0 space-y-1">
                <p className="line-clamp-2 text-sm font-semibold text-slate-900">
                  {activeBook.title}
                </p>
                <p className="text-xs text-slate-500 truncate">{activeBook.author}</p>
                <p className="text-xs font-medium text-indigo-600">{activeBook.totalPages} pages</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Current Page Reference (Page 1–{activeBook.totalPages})
              </label>
              <input
                type="number"
                min={1}
                max={activeBook.totalPages}
                value={effectivePage}
                onChange={(e) => setPageFocus(Number(e.target.value) || 1)}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm"
              />
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs text-slate-600 leading-relaxed space-y-1">
              <p className="font-semibold text-indigo-900">Book Citation Policy</p>
              <p>
                Answers cite page references when retrieved from your book, and explicitly state
                when an explanation uses general English knowledge.
              </p>
            </div>
          </CardContent>

          <div className="border-t border-slate-100 p-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => navigate('/read')}
            >
              <BookOpen className="h-4 w-4" />
              Open Book in Read Mode
            </Button>
          </div>
        </Card>

        {/* Right Chat Workspace */}
        <div className="lg:col-span-8 min-h-[460px] rounded-2xl border border-slate-200/90 bg-white shadow-soft overflow-hidden">
          <AiTutorPanel book={activeBook} currentPage={effectivePage} />
        </div>
      </div>
    </div>
  )
}

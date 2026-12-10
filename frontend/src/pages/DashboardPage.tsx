import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BookCheck,
  BookMarked,
  BookOpen,
  Clock,
  Headphones,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react'
import { BookCover } from '@/components/BookCover'
import { PdfUploadModal } from '@/components/PdfUploadModal'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Input'
import { useApp } from '@/context/AppContext'
import { formatDateRelative, formatDuration } from '@/lib/utils'
import { Book } from '@/types'

export function DashboardPage() {
  const { books, analytics, settings, setActiveBookId, loadSampleBook } = useApp()
  const navigate = useNavigate()
  const [uploadOpen, setUploadOpen] = useState(false)

  const sortedByRecent = [...books].sort(
    (a, b) => new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
  )
  const continueBook = sortedByRecent[0] || null
  const recentBooks = [...books]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  const openBookInReader = (book: Book) => {
    setActiveBookId(book.id)
    navigate('/read')
  }

  const handleLoadSample = async () => {
    const sample = await loadSampleBook()
    setActiveBookId(sample.id)
    navigate('/read')
  }

  const stats = [
    {
      label: 'Total Reading Time',
      value: formatDuration(analytics.totalReadingSeconds),
      icon: Clock,
      tint: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Words Learned',
      value: String(analytics.wordsLearned),
      icon: BookMarked,
      tint: 'bg-purple-50 text-purple-600',
    },
    {
      label: 'Books Completed',
      value: String(analytics.booksCompleted),
      icon: BookCheck,
      tint: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Listening Time',
      value: formatDuration(analytics.totalListeningSeconds),
      icon: Headphones,
      tint: 'bg-sky-50 text-sky-600',
    },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome to ReadHelp.ai
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Your personal AI-powered English reading companion. Read, listen, and understand every word.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Translation language:{' '}
            <span className="font-medium text-slate-600">{settings.nativeLanguage}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" />
            Upload New Book
          </Button>
        </div>
      </div>

      {/* Reading Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon
          return (
            <Card key={item.label} className="hover:shadow-card transition-shadow">
              <CardContent className="flex items-center justify-between p-5">
                <div>
                  <p className="text-xs font-medium text-slate-500">{item.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">{item.value}</p>
                </div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.tint}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </section>

      {books.length === 0 ? (
        /* Empty State */
        <Card className="border-dashed border-2 border-slate-200 bg-white">
          <CardContent className="flex flex-col items-center justify-center py-14 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              Your reading library is empty
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-500 leading-relaxed">
              Upload any English PDF book to start interactive word-by-word reading, native
              language lookup, synced audiobook playback, and Groq AI tutoring.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => setUploadOpen(true)}>
                <Upload className="h-4 w-4" />
                Upload PDF Book
              </Button>
              <Button variant="outline" onClick={handleLoadSample}>
                <Sparkles className="h-4 w-4 text-purple-600" />
                Load Sample English Book
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Continue Reading */}
          {continueBook && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Continue Reading</h2>
                <button
                  onClick={() => navigate('/library')}
                  className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View all books →
                </button>
              </div>
              <Card className="overflow-hidden border-indigo-100 bg-white shadow-soft">
                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                  <BookCover book={continueBook} className="h-36 w-28 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="indigo">
                        Page {continueBook.currentPage} of {continueBook.totalPages}
                      </Badge>
                      <span className="text-xs text-slate-400">
                        Last opened {formatDateRelative(continueBook.lastOpenedAt)}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 truncate">
                        {continueBook.title}
                      </h3>
                      <p className="text-sm text-slate-500">{continueBook.author}</p>
                    </div>
                    <div className="max-w-md space-y-1.5">
                      <div className="flex justify-between text-xs font-medium text-slate-600">
                        <span>Reading Progress</span>
                        <span>{continueBook.progressPercent}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${continueBook.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col gap-2 shrink-0">
                    <Button onClick={() => openBookInReader(continueBook)}>
                      <BookOpen className="h-4 w-4" />
                      Continue Reading
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setActiveBookId(continueBook.id)
                        navigate('/listen')
                      }}
                    >
                      <Headphones className="h-4 w-4" />
                      Listen
                    </Button>
                  </div>
                </div>
              </Card>
            </section>
          )}

          {/* Recently Uploaded Books */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">Recently Uploaded Books</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recentBooks.map((book) => (
                <Card
                  key={book.id}
                  className="flex flex-col justify-between transition hover:shadow-card"
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex gap-4">
                      <BookCover book={book} className="h-28 w-20 shrink-0" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <h3 className="line-clamp-2 text-base font-semibold text-slate-900">
                          {book.title}
                        </h3>
                        <p className="truncate text-xs text-slate-500">{book.author}</p>
                        <p className="text-[11px] text-slate-400 pt-1">
                          Opened {formatDateRelative(book.lastOpenedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>
                          Page {book.currentPage}/{book.totalPages}
                        </span>
                        <span className="font-semibold text-slate-700">
                          {book.progressPercent}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600"
                          style={{ width: `${book.progressPercent}%` }}
                        />
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => openBookInReader(book)}
                    >
                      Continue Reading
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}

      <PdfUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(book) => openBookInReader(book)}
      />
    </div>
  )
}

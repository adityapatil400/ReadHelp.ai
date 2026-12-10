import React, { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  Check,
  Headphones,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { BookCover } from '@/components/BookCover'
import { PdfUploadModal } from '@/components/PdfUploadModal'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge, Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useApp } from '@/context/AppContext'
import { formatDateRelative } from '@/lib/utils'
import { Book } from '@/types'

export function LibraryPage() {
  const {
    books,
    globalSearch,
    uploadPdfBook,
    loadSampleBook,
    renameBook,
    deleteBook,
    setActiveBookId,
  } = useApp()

  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [uploadOpen, setUploadOpen] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const [quickUploading, setQuickUploading] = useState(false)
  const [quickProgress, setQuickProgress] = useState(0)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAuthor, setEditAuthor] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const [deletingBook, setDeletingBook] = useState<Book | null>(null)

  const filteredBooks = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    if (!q) return books
    return books.filter(
      (b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    )
  }, [books, globalSearch])

  const handleQuickFile = async (file: File) => {
    setUploadError(null)
    setQuickUploading(true)
    setQuickProgress(10)
    try {
      await uploadPdfBook(file, (pct) => setQuickProgress(pct))
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'PDF upload failed.')
    } finally {
      setQuickUploading(false)
      setQuickProgress(0)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void handleQuickFile(file)
  }

  const openRename = (book: Book) => {
    setEditingBook(book)
    setEditTitle(book.title)
    setEditAuthor(book.author)
  }

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingBook) return
    setSavingEdit(true)
    try {
      await renameBook(editingBook.id, editTitle, editAuthor)
      setEditingBook(null)
    } finally {
      setSavingEdit(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingBook) return
    await deleteBook(deletingBook.id)
    setDeletingBook(null)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Library</h1>
          <p className="text-sm text-slate-500">
            Upload, organize, and track your English PDF books.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => void loadSampleBook()}>
            <Sparkles className="h-4 w-4 text-purple-600" />
            Add Sample Book
          </Button>
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="h-4 w-4" />
            Upload New Book
          </Button>
        </div>
      </div>

      {/* Inline Drag & Drop Upload Strip */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragActive(true)
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-5 transition ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/70'
            : 'border-slate-200 bg-white hover:border-indigo-300'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleQuickFile(file)
            e.target.value = ''
          }}
        />
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
              {quickUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <UploadCloud className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {quickUploading
                  ? `Processing PDF & extracting pages (${quickProgress}%)…`
                  : 'Drag & drop an English PDF book here'}
              </p>
              <p className="text-xs text-slate-500">
                Validated PDF files up to 50 MB • Instant page preview & text extraction
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={quickUploading}
            onClick={() => fileInputRef.current?.click()}
          >
            Browse Files
          </Button>
        </div>

        {quickUploading && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${quickProgress}%` }}
            />
          </div>
        )}

        {uploadError && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {uploadError}
          </div>
        )}
      </div>

      {/* Books Grid or Empty State */}
      {books.length === 0 ? (
        <Card className="border-slate-200">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <BookOpen className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No books uploaded yet</h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Drop a PDF above, browse your computer, or load our built-in sample book to try
              word-by-word translation and audio playback.
            </p>
            <div className="mt-6 flex gap-3">
              <Button onClick={() => setUploadOpen(true)}>Browse & Upload PDF</Button>
              <Button variant="outline" onClick={() => void loadSampleBook()}>
                Load Sample Book
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : filteredBooks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            No books match your search “{globalSearch}”.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book) => (
            <Card key={book.id} className="flex flex-col justify-between hover:shadow-card transition">
              <CardContent className="p-5 space-y-4">
                <div className="flex gap-4">
                  <BookCover book={book} className="h-32 w-24 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-1">
                      <h3 className="line-clamp-2 text-base font-semibold text-slate-900">
                        {book.title}
                      </h3>
                    </div>
                    <p className="truncate text-xs text-slate-500">{book.author}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <Badge variant="secondary">{book.totalPages} pages</Badge>
                      {book.ragIndexed && <Badge variant="indigo">RAG Indexed</Badge>}
                      {book.completed && <Badge variant="emerald">Completed</Badge>}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Last opened {formatDateRelative(book.lastOpenedAt)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>
                      Page {book.currentPage} of {book.totalPages}
                    </span>
                    <span className="font-semibold text-slate-700">{book.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${book.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setActiveBookId(book.id)
                      navigate('/read')
                    }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Read
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveBookId(book.id)
                      navigate('/listen')
                    }}
                    title="Listen in Audiobook Mode"
                  >
                    <Headphones className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => openRename(book)}
                    title="Rename book"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => setDeletingBook(book)}
                    title="Delete book"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      <PdfUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />

      {/* Rename Modal */}
      <Modal
        open={Boolean(editingBook)}
        onClose={() => setEditingBook(null)}
        title="Rename Book"
        description="Update the title and author shown in your library."
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Book Title</label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Author</label>
            <Input
              value={editAuthor}
              onChange={(e) => setEditAuthor(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditingBook(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEdit}>
              <Check className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingBook)}
        onClose={() => setDeletingBook(null)}
        title="Delete Book"
        description="This removes the book and its reading progress from your library."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-slate-900">{deletingBook?.title}</span>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeletingBook(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete}>
              Delete Book
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

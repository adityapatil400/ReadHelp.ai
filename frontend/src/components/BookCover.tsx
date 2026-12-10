import { BookOpen } from 'lucide-react'
import { Book } from '@/types'
import { cn } from '@/lib/utils'

interface BookCoverProps {
  book: Book
  className?: string
}

export function BookCover({ book, className }: BookCoverProps) {
  if (book.coverThumbnail) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-sm',
          className
        )}
      >
        <img
          src={book.coverThumbnail}
          alt={book.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 via-slate-900/30 to-transparent p-2">
          <p className="line-clamp-2 text-[11px] font-semibold leading-tight text-white">
            {book.title}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative flex flex-col justify-between overflow-hidden rounded-lg bg-gradient-to-br p-3 text-white shadow-sm',
        book.coverColor || 'from-indigo-500 to-purple-600',
        className
      )}
    >
      <div className="flex items-center justify-between opacity-80">
        <BookOpen className="h-4 w-4" />
        <span className="text-[10px] font-semibold uppercase tracking-wider">PDF</span>
      </div>
      <div>
        <p className="line-clamp-3 text-xs font-bold leading-snug">{book.title}</p>
        <p className="mt-1 line-clamp-1 text-[10px] text-white/80">{book.author}</p>
      </div>
    </div>
  )
}

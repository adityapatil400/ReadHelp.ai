import { Book } from '@/types'

const DB_NAME = 'readhelp_local_db'
const DB_VERSION = 2
const BOOKS_STORE = 'books'
const PDF_FILES_STORE = 'pdf_files'
const SYNC_QUEUE_KEY = 'readhelp_pending_progress_sync_v1'

export interface PendingProgressSync {
  bookId: string
  currentPage: number
  bookmarks?: number[]
  readingSecondsDelta?: number
  listeningSecondsDelta?: number
  updatedAt: string
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(BOOKS_STORE)) {
        db.createObjectStore(BOOKS_STORE, { keyPath: 'id' })
      }
      if (!db.objectStoreNames.contains(PDF_FILES_STORE)) {
        db.createObjectStore(PDF_FILES_STORE, { keyPath: 'bookId' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'))
  })
}

export async function saveBookLocally(book: Book): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction(BOOKS_STORE, 'readwrite')
    tx.objectStore(BOOKS_STORE).put(book)
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // Gracefully ignore if IndexedDB is blocked
  }
}

export async function saveBooksLocally(books: Book[]): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction(BOOKS_STORE, 'readwrite')
    const store = tx.objectStore(BOOKS_STORE)
    for (const book of books) {
      store.put(book)
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // ignore
  }
}

export async function getLocalBooks(): Promise<Book[]> {
  try {
    const db = await openDb()
    const tx = db.transaction(BOOKS_STORE, 'readonly')
    const req = tx.objectStore(BOOKS_STORE).getAll()
    const rows = await new Promise<Book[]>((resolve, reject) => {
      req.onsuccess = () => resolve((req.result || []) as Book[])
      req.onerror = () => reject(req.error)
    })
    db.close()
    return rows.sort(
      (a, b) =>
        new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime()
    )
  } catch {
    return []
  }
}

export async function deleteLocalBook(bookId: string): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction([BOOKS_STORE, PDF_FILES_STORE], 'readwrite')
    tx.objectStore(BOOKS_STORE).delete(bookId)
    tx.objectStore(PDF_FILES_STORE).delete(bookId)
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
  } catch {
    // ignore
  }
}

/**
 * Store raw PDF binary locally in IndexedDB (never in localStorage).
 */
export async function savePdfBufferLocally(
  bookId: string,
  name: string,
  buffer: ArrayBuffer
): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction(PDF_FILES_STORE, 'readwrite')
    tx.objectStore(PDF_FILES_STORE).put({
      bookId,
      name,
      type: 'application/pdf',
      size: buffer.byteLength,
      data: buffer.slice(0),
      savedAt: new Date().toISOString(),
    })
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // ignore
  }
}

export async function savePdfFileLocally(bookId: string, file: File): Promise<void> {
  try {
    const buffer = await file.arrayBuffer()
    await savePdfBufferLocally(bookId, file.name, buffer)
  } catch {
    // ignore
  }
}

export async function getPdfFileLocally(bookId: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb()
    const tx = db.transaction(PDF_FILES_STORE, 'readonly')
    const req = tx.objectStore(PDF_FILES_STORE).get(bookId)
    const record = await new Promise<{ data?: ArrayBuffer } | undefined>((resolve, reject) => {
      req.onsuccess = () => resolve(req.result as { data?: ArrayBuffer } | undefined)
      req.onerror = () => reject(req.error)
    })
    db.close()
    return record?.data ? record.data.slice(0) : null
  } catch {
    return null
  }
}

export async function clearAllOfflineBooks(): Promise<void> {
  try {
    const db = await openDb()
    const tx = db.transaction([BOOKS_STORE, PDF_FILES_STORE], 'readwrite')
    tx.objectStore(BOOKS_STORE).clear()
    tx.objectStore(PDF_FILES_STORE).clear()
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    })
    db.close()
  } catch {
    // ignore
  }
}

export function queueProgressSync(item: PendingProgressSync): void {
  try {
    const existing = getPendingProgressQueue()
    const filtered = existing.filter((x) => x.bookId !== item.bookId)
    const prev = existing.find((x) => x.bookId === item.bookId)
    filtered.push({
      ...item,
      readingSecondsDelta:
        (prev?.readingSecondsDelta || 0) + (item.readingSecondsDelta || 0),
      listeningSecondsDelta:
        (prev?.listeningSecondsDelta || 0) + (item.listeningSecondsDelta || 0),
    })
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(filtered))
  } catch {
    // ignore
  }
}

export function getPendingProgressQueue(): PendingProgressSync[] {
  try {
    const raw = localStorage.getItem(SYNC_QUEUE_KEY)
    return raw ? (JSON.parse(raw) as PendingProgressSync[]) : []
  } catch {
    return []
  }
}

export function clearPendingProgressQueue(): void {
  try {
    localStorage.removeItem(SYNC_QUEUE_KEY)
  } catch {
    // ignore
  }
}

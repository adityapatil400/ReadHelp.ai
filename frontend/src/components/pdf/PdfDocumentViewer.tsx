import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import { AlertTriangle, FileWarning, Loader2, RefreshCw, Upload } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PdfPageView } from '@/components/pdf/PdfPageView'
import { getPdfFileLocally, savePdfBufferLocally } from '@/lib/offlineCache'
import { pdfjsLib } from '@/lib/pdfWorker'
import {
  NormalizedRect,
  TextSelectionActionHit,
  WordInteractionHit,
} from '@/lib/pdfWordInteraction'
import { buildSampleBookPdfBytes } from '@/lib/samplePdfGenerator'
import { cn } from '@/lib/utils'
import { api } from '@/services/api'
import { Book, DifficultyThreshold, HighlightMode, ReadingTheme } from '@/types'

export type PdfZoomMode = 'fit-width' | 'fit-page' | 'custom'

export interface PdfViewerHandle {
  scrollToPage: (pageNumber: number) => void
  downloadPdf: () => void
}

interface PdfDocumentViewerProps {
  book: Book
  currentPage: number
  zoomMode: PdfZoomMode
  customScale: number
  theme: ReadingTheme
  allowOfflineCache: boolean
  searchQuery: string
  activeHighlight: { pageNumber: number; rect: NormalizedRect } | null
  savedWordsLower: Set<string>
  recentWordsLower: Set<string>
  highlightMode: HighlightMode
  difficultyThreshold: DifficultyThreshold
  hoverDictionary: boolean
  onPageChange: (pageNumber: number) => void
  onTotalPagesDetected?: (totalPages: number) => void
  onScaleComputed?: (scale: number) => void
  onSearchMatchesChange?: (matchingPages: number[]) => void
  onWordInteract: (hit: WordInteractionHit & { pageNumber: number }) => void
  onTextSelection?: (hit: TextSelectionActionHit & { pageNumber: number }) => void
  onClearSelection: () => void
  onGoToLibrary?: () => void
}

const SURROUND_BG: Record<ReadingTheme, string> = {
  light: 'bg-[#F1F3F6]',
  sepia: 'bg-[#EDE3CE]',
  dark: 'bg-[#111318]',
  slate: 'bg-[#111318]',
}

export const PdfDocumentViewer = React.forwardRef<PdfViewerHandle, PdfDocumentViewerProps>(
  function PdfDocumentViewer(
    {
      book,
      currentPage,
      zoomMode,
      customScale,
      theme,
      allowOfflineCache,
      searchQuery,
      activeHighlight,
      savedWordsLower,
      recentWordsLower,
      highlightMode,
      difficultyThreshold,
      hoverDictionary,
      onPageChange,
      onTotalPagesDetected,
      onScaleComputed,
      onSearchMatchesChange,
      onWordInteract,
      onTextSelection,
      onClearSelection,
      onGoToLibrary,
    },
    ref
  ) {
    const scrollContainerRef = useRef<HTMLDivElement | null>(null)
    const pageElementsRef = useRef<Map<number, HTMLDivElement>>(new Map())
    const pdfBytesRef = useRef<Uint8Array | null>(null)
    const programmaticScrollLockUntilRef = useRef<number>(0)
    const currentPageRef = useRef<number>(currentPage)
    currentPageRef.current = currentPage

    const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
    const [numPages, setNumPages] = useState<number>(book.totalPages || 1)
    const [basePageSize, setBasePageSize] = useState<{ width: number; height: number }>({
      width: 612,
      height: 792,
    })
    const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
      width: 820,
      height: 720,
    })
    const [loading, setLoading] = useState<boolean>(true)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [reloadNonce, setReloadNonce] = useState(0)
    const [visiblePages, setVisiblePages] = useState<Set<number>>(() => new Set([currentPage || 1]))
    const [pageTextCache, setPageTextCache] = useState<Record<number, string>>({})

    // Measure scroll container continuously for crisp Fit-Width / Fit-Page scaling
    useEffect(() => {
      const el = scrollContainerRef.current
      if (!el) return

      const updateSize = () => {
        setContainerSize({
          width: el.clientWidth || 820,
          height: el.clientHeight || 720,
        })
      }
      updateSize()

      const ro = new ResizeObserver(updateSize)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])

    // Compute active PDF render scale from zoomMode + container dimensions
    const computedScale = React.useMemo(() => {
      const padX = containerSize.width < 520 ? 24 : 44
      const padY = 56
      const availW = Math.max(220, containerSize.width - padX)
      const availH = Math.max(260, containerSize.height - padY)

      if (zoomMode === 'fit-width') {
        return Math.max(0.25, Math.min(2.4, availW / Math.max(1, basePageSize.width)))
      }
      if (zoomMode === 'fit-page') {
        const wScale = availW / Math.max(1, basePageSize.width)
        const hScale = availH / Math.max(1, basePageSize.height)
        return Math.max(0.25, Math.min(2.4, Math.min(wScale, hScale)))
      }
      return Math.max(0.3, Math.min(3.0, customScale))
    }, [zoomMode, customScale, containerSize.width, containerSize.height, basePageSize])

    useEffect(() => {
      onScaleComputed?.(computedScale)
    }, [computedScale, onScaleComputed])

    // Load original PDF document (IndexedDB -> Sample PDF -> Backend /file endpoint)
    useEffect(() => {
      let cancelled = false
      let loadingTask: PDFDocumentLoadingTask | null = null
      let activeDoc: PDFDocumentProxy | null = null

      async function loadDocument() {
        setLoading(true)
        setLoadError(null)
        setPdfDoc(null)
        setPageTextCache({})
        pdfBytesRef.current = null

        try {
          let rawBuffer: ArrayBuffer | null = await getPdfFileLocally(book.id)

          if (!rawBuffer) {
            if (book.isSample) {
              const sampleBytes = buildSampleBookPdfBytes(book)
              const copy = new Uint8Array(sampleBytes.byteLength)
              copy.set(sampleBytes)
              rawBuffer = copy.buffer
            } else {
              rawBuffer = await api.fetchBookPdfBytes(book.id)
              if (allowOfflineCache && rawBuffer.byteLength > 0) {
                void savePdfBufferLocally(book.id, `${book.title || 'book'}.pdf`, rawBuffer)
              }
            }
          }

          if (cancelled) return
          if (!rawBuffer) {
            throw new Error('Original PDF data is empty or unavailable.')
          }

          // Keep one intact copy for user download and pass an independent copy to PDF.js worker
          const downloadCopy = new Uint8Array(rawBuffer.slice(0))
          pdfBytesRef.current = downloadCopy
          const workerCopy = new Uint8Array(rawBuffer.slice(0))

          loadingTask = pdfjsLib.getDocument({
            data: workerCopy,
            disableAutoFetch: false,
            disableStream: false,
          })
          activeDoc = await loadingTask.promise
          if (cancelled) {
            await activeDoc.destroy()
            return
          }

          const firstPage = await activeDoc.getPage(1)
          const baseVp = firstPage.getViewport({ scale: 1 })
          if (!cancelled) {
            setBasePageSize({ width: baseVp.width, height: baseVp.height })
            setNumPages(activeDoc.numPages)
            onTotalPagesDetected?.(activeDoc.numPages)
            setPdfDoc(activeDoc)
          }
        } catch (err) {
          if (!cancelled) {
            const msg =
              err instanceof Error
                ? err.message
                : 'The PDF file could not be decoded or is missing.'
            setLoadError(msg)
          }
        } finally {
          if (!cancelled) {
            setLoading(false)
          }
        }
      }

      void loadDocument()

      return () => {
        cancelled = true
        try {
          void loadingTask?.destroy()
        } catch {
          // ignore
        }
        try {
          void activeDoc?.destroy()
        } catch {
          // ignore
        }
      }
    }, [book.id, book.isSample, allowOfflineCache, reloadNonce])

    // Scroll to initial/restored last-read page once document mounts
    const initialScrollDoneForRef = useRef<string>('')
    useEffect(() => {
      if (!pdfDoc) return
      if (initialScrollDoneForRef.current === book.id) return
      initialScrollDoneForRef.current = book.id

      const target = Math.max(1, Math.min(pdfDoc.numPages, currentPageRef.current || 1))
      setVisiblePages(new Set([target, Math.max(1, target - 1), Math.min(pdfDoc.numPages, target + 1)]))

      if (target > 1) {
        window.requestAnimationFrame(() => {
          const el = pageElementsRef.current.get(target)
          if (el) {
            programmaticScrollLockUntilRef.current = Date.now() + 700
            el.scrollIntoView({ behavior: 'auto', block: 'start' })
          }
        })
      }
    }, [pdfDoc, book.id])

    // Observe page visibility for lazy rendering + tracking current scroll page
    useEffect(() => {
      const rootEl = scrollContainerRef.current
      if (!pdfDoc || !rootEl) return

      const ratios = new Map<number, number>()

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const pageNum = Number(
              (entry.target as HTMLElement).getAttribute('data-page-number') || '0'
            )
            if (!pageNum) continue
            if (entry.isIntersecting) {
              ratios.set(pageNum, entry.intersectionRatio)
            } else {
              ratios.delete(pageNum)
            }
          }

          setVisiblePages((prev) => {
            const next = new Set<number>()
            ratios.forEach((_, p) => next.add(p))
            if (next.size === 0) return prev
            return next
          })

          // Avoid fighting programmatic scrollToPage jumps
          if (Date.now() < programmaticScrollLockUntilRef.current) return

          let bestPage = 0
          let bestRatio = 0
          ratios.forEach((ratio, p) => {
            if (ratio > bestRatio) {
              bestRatio = ratio
              bestPage = p
            }
          })
          if (bestPage > 0 && bestPage !== currentPageRef.current) {
            onPageChange(bestPage)
          }
        },
        {
          root: rootEl,
          rootMargin: '420px 0px',
          threshold: [0.05, 0.25, 0.55],
        }
      )

      pageElementsRef.current.forEach((el) => observer.observe(el))
      return () => observer.disconnect()
    }, [pdfDoc, numPages, onPageChange])

    const registerPageEl = useCallback((pageNumber: number, el: HTMLDivElement | null) => {
      if (el) {
        pageElementsRef.current.set(pageNumber, el)
      } else {
        pageElementsRef.current.delete(pageNumber)
      }
    }, [])

    useImperativeHandle(
      ref,
      () => ({
        scrollToPage(pageNumber: number) {
          const clamped = Math.max(1, Math.min(numPages, pageNumber))
          programmaticScrollLockUntilRef.current = Date.now() + 750
          setVisiblePages((prev) => {
            const next = new Set(prev)
            next.add(clamped)
            if (clamped > 1) next.add(clamped - 1)
            if (clamped < numPages) next.add(clamped + 1)
            return next
          })
          const el = pageElementsRef.current.get(clamped)
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        },
        downloadPdf() {
          if (!book.isSample && !book.id.startsWith('local-')) {
            const a = document.createElement('a')
            a.href = api.getBookFileUrl(book.id, true)
            a.download = `${book.title || 'book'}.pdf`
            document.body.appendChild(a)
            a.click()
            a.remove()
            return
          }
          const bytes = pdfBytesRef.current
          if (!bytes) return
          const blobCopy = new Uint8Array(bytes.byteLength)
          blobCopy.set(bytes)
          const blob = new Blob([blobCopy.buffer], { type: 'application/pdf' })
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `${(book.title || 'book').replace(/[^\w.-]+/g, '_')}.pdf`
          document.body.appendChild(a)
          a.click()
          a.remove()
          window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        },
      }),
      [book.id, book.isSample, book.title, numPages]
    )

    // Search inside PDF across all pages (using extracted text + lazy PDF.js page text fallback)
    useEffect(() => {
      const q = searchQuery.trim().toLowerCase()
      if (q.length < 2) {
        onSearchMatchesChange?.([])
        return
      }

      let cancelled = false
      async function runSearch() {
        const matched: number[] = []
        for (let p = 1; p <= numPages; p++) {
          let txt = pageTextCache[p]
          if (!txt && pdfDoc) {
            const cachedBookPage = book.pages.find((bp) => bp.pageNumber === p)?.text
            if (cachedBookPage && !cachedBookPage.includes('no extractable text')) {
              txt = cachedBookPage
            } else {
              try {
                const page = await pdfDoc.getPage(p)
                const content = await page.getTextContent()
                txt = content.items
                  .map((it) => ('str' in it ? it.str : ''))
                  .join(' ')
              } catch {
                txt = ''
              }
            }
          }
          if (txt && txt.toLowerCase().includes(q)) {
            matched.push(p)
          }
        }
        if (!cancelled) {
          onSearchMatchesChange?.(matched)
        }
      }

      void runSearch()
      return () => {
        cancelled = true
      }
    }, [searchQuery, numPages, pdfDoc, book.pages, pageTextCache, onSearchMatchesChange])

    const handleOcrText = useCallback((pageNumber: number, text: string) => {
      setPageTextCache((prev) => ({ ...prev, [pageNumber]: text }))
    }, [])

    // Determine lazy rendering window: visible pages ± 1 + current page ± 2 (max ~8 active canvases at once)
    const shouldRenderPage = useCallback(
      (pageNum: number) => {
        if (Math.abs(pageNum - currentPage) <= 2) return true
        for (const vp of visiblePages) {
          if (Math.abs(pageNum - vp) <= 1) return true
        }
        return false
      },
      [currentPage, visiblePages]
    )

    const fallbackSize = {
      width: Math.max(1, Math.floor(basePageSize.width * computedScale)),
      height: Math.max(1, Math.floor(basePageSize.height * computedScale)),
    }

    return (
      <div
        ref={scrollContainerRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClearSelection()
        }}
        className={cn(
          'relative flex-1 overflow-auto px-3 py-5 sm:px-6 transition-colors',
          SURROUND_BG[theme]
        )}
      >
        {loading && (
          <div className="flex h-full min-h-[360px] flex-col items-center justify-center gap-3 text-slate-600">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            <p className="text-sm font-medium">Loading original PDF pages...</p>
          </div>
        )}

        {!loading && loadError && (
          <div className="mx-auto my-12 max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              {loadError.includes('404') ? (
                <FileWarning className="h-6 w-6" />
              ) : (
                <AlertTriangle className="h-6 w-6" />
              )}
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              Unable to Display Original PDF
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{loadError}</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setReloadNonce((n) => n + 1)}>
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
              {onGoToLibrary && (
                <Button size="sm" onClick={onGoToLibrary}>
                  <Upload className="h-3.5 w-3.5" />
                  My Library
                </Button>
              )}
            </div>
          </div>
        )}

        {!loading && !loadError && pdfDoc && (
          <div className="mx-auto flex flex-col items-center gap-6 pb-10">
            {Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
              <PdfPageView
                key={`${book.id}-${pageNum}`}
                pdfDoc={pdfDoc}
                pageNumber={pageNum}
                scale={computedScale}
                theme={theme}
                fallbackSize={fallbackSize}
                shouldRender={shouldRenderPage(pageNum)}
                isBookmarked={book.bookmarks.includes(pageNum)}
                searchQuery={searchQuery}
                activeHighlightRect={
                  activeHighlight?.pageNumber === pageNum ? activeHighlight.rect : null
                }
                savedWordsLower={savedWordsLower}
                recentWordsLower={recentWordsLower}
                highlightMode={highlightMode}
                difficultyThreshold={difficultyThreshold}
                hoverDictionary={hoverDictionary}
                onWordInteract={onWordInteract}
                onTextSelection={onTextSelection}
                onTextExtractedFromOcr={handleOcrText}
                registerPageEl={registerPageEl}
              />
            ))}
          </div>
        )}
      </div>
    )
  }
)

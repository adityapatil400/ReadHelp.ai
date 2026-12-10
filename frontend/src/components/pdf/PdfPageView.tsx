import React, { useCallback, useEffect, useRef, useState } from 'react'
import { TextLayer, type PDFDocumentProxy, type PDFPageProxy, type RenderTask } from 'pdfjs-dist'
import { Bookmark, Loader2, ScanText } from 'lucide-react'
import { OcrPageResult, recognizeScannedCanvas } from '@/lib/ocrService'
import {
  findHighlightedWordRectsInLayer,
  findSearchRectsInLayer,
  HighlightedWordRect,
  NormalizedRect,
  resolveTextSelectionInLayer,
  resolveWordAtPoint,
  TextSelectionActionHit,
  WordInteractionHit,
} from '@/lib/pdfWordInteraction'
import { cn } from '@/lib/utils'
import { DifficultyThreshold, HighlightMode, ReadingTheme } from '@/types'

interface PdfPageViewProps {
  pdfDoc: PDFDocumentProxy
  pageNumber: number
  scale: number
  theme: ReadingTheme
  fallbackSize: { width: number; height: number }
  shouldRender: boolean
  isBookmarked: boolean
  searchQuery: string
  activeHighlightRect: NormalizedRect | null
  savedWordsLower: Set<string>
  recentWordsLower: Set<string>
  highlightMode: HighlightMode
  difficultyThreshold: DifficultyThreshold
  hoverDictionary: boolean
  onWordInteract: (hit: WordInteractionHit & { pageNumber: number }) => void
  onTextSelection?: (hit: TextSelectionActionHit & { pageNumber: number }) => void
  onTextExtractedFromOcr?: (pageNumber: number, text: string) => void
  registerPageEl: (pageNumber: number, el: HTMLDivElement | null) => void
}

export const PdfPageView: React.FC<PdfPageViewProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  theme,
  fallbackSize,
  shouldRender,
  isBookmarked,
  searchQuery,
  activeHighlightRect,
  savedWordsLower,
  recentWordsLower,
  highlightMode,
  difficultyThreshold,
  hoverDictionary,
  onWordInteract,
  onTextSelection,
  onTextExtractedFromOcr,
  registerPageEl,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null)
  const pageSurfaceRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const textLayerRef = useRef<HTMLDivElement | null>(null)
  const hoverTimerRef = useRef<number | null>(null)

  const [pageSize, setPageSize] = useState<{ width: number; height: number }>(fallbackSize)
  const [rendering, setRendering] = useState(false)
  const [renderError, setRenderError] = useState<string | null>(null)
  const [textLayerReady, setTextLayerReady] = useState(false)
  const [isScanned, setIsScanned] = useState(false)
  const [ocrRunning, setOcrRunning] = useState(false)
  const [ocrResult, setOcrResult] = useState<OcrPageResult | null>(null)
  const [hoverRect, setHoverRect] = useState<NormalizedRect | null>(null)
  const [searchRects, setSearchRects] = useState<NormalizedRect[]>([])
  const [vocabRects, setVocabRects] = useState<HighlightedWordRect[]>([])

  const setRefs = useCallback(
    (el: HTMLDivElement | null) => {
      outerRef.current = el
      registerPageEl(pageNumber, el)
    },
    [pageNumber, registerPageEl]
  )

  // Sync proportional placeholder box when scale changes before render
  useEffect(() => {
    setPageSize((prev) => ({
      width: prev.width || fallbackSize.width,
      height: prev.height || fallbackSize.height,
    }))
  }, [fallbackSize.width, fallbackSize.height])

  // Render original PDF page canvas + PDF.js interactive textLayer lazily
  useEffect(() => {
    let cancelled = false
    let renderTask: RenderTask | null = null
    let textLayer: TextLayer | null = null
    let pageProxy: PDFPageProxy | null = null

    const canvas = canvasRef.current
    const textLayerEl = textLayerRef.current

    if (!shouldRender) {
      // Free backing canvas memory when scrolled far away on large PDFs
      if (canvas) {
        canvas.width = 0
        canvas.height = 0
      }
      if (textLayerEl) {
        textLayerEl.innerHTML = ''
      }
      setTextLayerReady(false)
      setSearchRects([])
      setVocabRects([])
      return
    }

    async function renderPage() {
      if (!canvas || !textLayerEl) return
      setRendering(true)
      setRenderError(null)
      setTextLayerReady(false)

      try {
        pageProxy = await pdfDoc.getPage(pageNumber)
        if (cancelled) return

        const viewport = pageProxy.getViewport({ scale })
        const width = Math.max(1, Math.floor(viewport.width))
        const height = Math.max(1, Math.floor(viewport.height))
        setPageSize({ width, height })

        const outputScale = Math.min(window.devicePixelRatio || 1, 2.2)
        canvas.width = Math.floor(width * outputScale)
        canvas.height = Math.floor(height * outputScale)
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`

        const ctx = canvas.getContext('2d', { alpha: false })
        if (!ctx) {
          throw new Error('Canvas 2D context unavailable')
        }

        // Fill crisp white page backdrop matching original PDF sheet
        ctx.save()
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.restore()

        const transform =
          outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined

        renderTask = pageProxy.render({
          canvasContext: ctx,
          viewport,
          transform,
        })
        await renderTask.promise
        if (cancelled) return

        // Render PDF.js TextLayer aligned strictly with viewport scale
        textLayerEl.innerHTML = ''
        textLayerEl.style.setProperty('--scale-factor', String(viewport.scale))

        const textContent = await pageProxy.getTextContent()
        if (cancelled) return

        const extractedChars = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join('')
          .replace(/\s+/g, '')

        const scanned = extractedChars.length < 15
        setIsScanned(scanned)

        if (!scanned) {
          textLayer = new TextLayer({
            textContentSource: textContent,
            container: textLayerEl,
            viewport,
          })
          await textLayer.render()
          if (!cancelled) {
            setTextLayerReady(true)
          }
        }
      } catch (err) {
        const name = (err as { name?: string })?.name
        if (!cancelled && name !== 'RenderingCancelledException' && name !== 'AbortException') {
          setRenderError(err instanceof Error ? err.message : 'Failed to render PDF page')
        }
      } finally {
        if (!cancelled) {
          setRendering(false)
        }
      }
    }

    void renderPage()

    return () => {
      cancelled = true
      try {
        renderTask?.cancel()
      } catch {
        // ignore cancel error
      }
      try {
        textLayer?.cancel()
      } catch {
        // ignore cancel error
      }
      try {
        pageProxy?.cleanup()
      } catch {
        // ignore cleanup error
      }
    }
  }, [pdfDoc, pageNumber, scale, shouldRender])

  // Render aligned OCR word spans when scanned page has OCR results
  useEffect(() => {
    const textLayerEl = textLayerRef.current
    if (!shouldRender || !isScanned || !ocrResult || !textLayerEl) return

    textLayerEl.innerHTML = ''
    const sx = pageSize.width / Math.max(1, ocrResult.canvasWidth)
    const sy = pageSize.height / Math.max(1, ocrResult.canvasHeight)

    const fragment = document.createDocumentFragment()
    for (const w of ocrResult.words) {
      const span = document.createElement('span')
      span.className = 'ocr-word-span'
      span.textContent = `${w.text} `
      const left = w.x0 * sx
      const top = w.y0 * sy
      const boxWidth = Math.max(4, (w.x1 - w.x0) * sx)
      const boxHeight = Math.max(10, (w.y1 - w.y0) * sy)
      span.style.left = `${left}px`
      span.style.top = `${top}px`
      span.style.width = `${boxWidth}px`
      span.style.height = `${boxHeight}px`
      span.style.fontSize = `${Math.max(8, boxHeight * 0.86)}px`
      fragment.appendChild(span)
    }
    textLayerEl.appendChild(fragment)
    setTextLayerReady(true)
  }, [shouldRender, isScanned, ocrResult, pageSize.width, pageSize.height])

  // Compute search highlight boxes and subtle difficult/saved word underlines in Layer 3
  useEffect(() => {
    const textLayerEl = textLayerRef.current
    const surfaceEl = pageSurfaceRef.current
    if (!shouldRender || !textLayerReady || !textLayerEl || !surfaceEl) {
      setSearchRects([])
      setVocabRects([])
      return
    }

    const frame = window.requestAnimationFrame(() => {
      setSearchRects(
        searchQuery.trim().length >= 2
          ? findSearchRectsInLayer(textLayerEl, surfaceEl, searchQuery)
          : []
      )
      setVocabRects(
        findHighlightedWordRectsInLayer(
          textLayerEl,
          surfaceEl,
          savedWordsLower,
          recentWordsLower,
          highlightMode,
          difficultyThreshold
        )
      )
    })

    return () => window.cancelAnimationFrame(frame)
  }, [
    shouldRender,
    textLayerReady,
    searchQuery,
    savedWordsLower,
    recentWordsLower,
    highlightMode,
    difficultyThreshold,
    scale,
  ])

  const handleRunOcr = async () => {
    const canvas = canvasRef.current
    if (!canvas || canvas.width === 0 || ocrRunning) return
    setOcrRunning(true)
    try {
      const result = await recognizeScannedCanvas(canvas)
      setOcrResult(result)
      if (result.fullText && onTextExtractedFromOcr) {
        onTextExtractedFromOcr(pageNumber, result.fullText)
      }
    } catch (err) {
      setRenderError(err instanceof Error ? err.message : 'OCR failed on scanned page')
    } finally {
      setOcrRunning(false)
    }
  }

  const handleLayerMouseUp = () => {
    const textLayerEl = textLayerRef.current
    const surfaceEl = pageSurfaceRef.current
    if (!textLayerEl || !surfaceEl || !onTextSelection) return
    const selHit = resolveTextSelectionInLayer(textLayerEl, surfaceEl)
    if (selHit) {
      onTextSelection({ ...selHit, pageNumber })
    }
  }

  const handleLayerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const textLayerEl = textLayerRef.current
    const surfaceEl = pageSurfaceRef.current
    if (!textLayerEl || !surfaceEl) return
    // If multi-word selection is active, handleLayerMouseUp opens selection quick-actions bar
    if (resolveTextSelectionInLayer(textLayerEl, surfaceEl)) {
      e.stopPropagation()
      return
    }
    const hit = resolveWordAtPoint(textLayerEl, surfaceEl, e.clientX, e.clientY, true)
    if (!hit) return
    e.stopPropagation()
    onWordInteract({ ...hit, pageNumber })
  }

  const handleLayerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const textLayerEl = textLayerRef.current
    const surfaceEl = pageSurfaceRef.current
    if (!textLayerEl || !surfaceEl) return

    const preview = resolveWordAtPoint(textLayerEl, surfaceEl, e.clientX, e.clientY, false)
    setHoverRect(preview ? preview.rect : null)

    if (!hoverDictionary) return
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      return
    }

    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current)
    }
    if (!preview) return

    const cx = e.clientX
    const cy = e.clientY
    hoverTimerRef.current = window.setTimeout(() => {
      const hit = resolveWordAtPoint(textLayerEl, surfaceEl, cx, cy, false)
      if (hit) {
        onWordInteract({ ...hit, pageNumber })
      }
    }, 360)
  }

  const handleLayerMouseLeave = () => {
    setHoverRect(null)
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current)
      hoverTimerRef.current = null
    }
  }

  const isDarkTheme = theme === 'dark' || theme === 'slate'
  const isSepiaTheme = theme === 'sepia'

  return (
    <div
      ref={setRefs}
      data-page-number={pageNumber}
      className="flex flex-col items-center gap-1.5"
    >
      {/* Subtle Page Header Strip outside the PDF sheet */}
      <div
        className="flex items-center justify-between text-[11px] font-medium px-1"
        style={{ width: pageSize.width }}
      >
        <div
          className={cn(
            'flex items-center gap-2',
            isDarkTheme ? 'text-slate-400' : isSepiaTheme ? 'text-[#7C6850]' : 'text-slate-500'
          )}
        >
          <span>Page {pageNumber}</span>
          {isBookmarked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
              <Bookmark className="h-2.5 w-2.5 fill-current" />
              Bookmarked
            </span>
          )}
          {isScanned && !ocrResult && (
            <button
              type="button"
              onClick={() => void handleRunOcr()}
              disabled={ocrRunning}
              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
            >
              {ocrRunning ? (
                <>
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                  Running OCR...
                </>
              ) : (
                <>
                  <ScanText className="h-2.5 w-2.5" />
                  Scanned Page • Enable OCR
                </>
              )}
            </button>
          )}
          {isScanned && ocrResult && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <ScanText className="h-2.5 w-2.5" />
              OCR Active ({ocrResult.words.length} words)
            </span>
          )}
        </div>

        {rendering && (
          <span className="inline-flex items-center gap-1 text-indigo-600">
            <Loader2 className="h-3 w-3 animate-spin" />
            Rendering...
          </span>
        )}
      </div>

      {/* Original PDF Page Sheet Stack: Layer 1 Canvas -> Layer 2 TextLayer -> Layer 3 Highlights */}
      <div
        ref={pageSurfaceRef}
        className={cn(
          'pdf-page-container relative overflow-hidden select-text rounded-[6px]',
          isDarkTheme
            ? 'pdf-dark-page bg-[#1A1D24] shadow-lg ring-1 ring-slate-700/80'
            : isSepiaTheme
              ? 'pdf-sepia-page bg-[#FAF4E8] shadow-md ring-1 ring-[#E2D6BD]'
              : 'bg-white shadow-soft ring-1 ring-slate-200/90',
          !shouldRender && (isDarkTheme ? 'bg-slate-800/70' : 'bg-slate-200/70')
        )}
        style={{
          width: pageSize.width,
          height: pageSize.height,
        }}
      >
        {/* Layer 1: Original PDF Canvas */}
        <canvas ref={canvasRef} className="block" />

        {/* Layer 3 (Rendered behind transparent textLayer selection, above canvas): Visual Word & Search Highlights */}
        <div className="pointer-events-none absolute inset-0 z-[1]">
          {vocabRects.map((r, idx) => (
            <div
              key={`v-${idx}`}
              style={{ left: r.left, top: r.top, width: r.width, height: r.height }}
              className={cn(
                'absolute',
                r.kind === 'saved'
                  ? 'border-b-2 border-solid border-indigo-600/85'
                  : r.kind === 'recent'
                    ? 'rounded-[3px] bg-amber-300/30'
                    : 'border-b border-dotted border-indigo-500/70'
              )}
            />
          ))}

          {searchRects.map((r, idx) => (
            <div
              key={`s-${idx}`}
              style={{ left: r.left, top: r.top, width: r.width, height: r.height }}
              className="absolute rounded-[2px] bg-amber-300/45 ring-1 ring-amber-500/60"
            />
          ))}

          {hoverRect && (
            <div
              style={{
                left: hoverRect.left - 1,
                top: hoverRect.top - 1,
                width: hoverRect.width + 2,
                height: hoverRect.height + 2,
              }}
              className="absolute rounded-[3px] bg-indigo-500/12 border-b-2 border-indigo-500/80 transition-all duration-75"
            />
          )}

          {activeHighlightRect && (
            <div
              style={{
                left: activeHighlightRect.left - 2,
                top: activeHighlightRect.top - 2,
                width: activeHighlightRect.width + 4,
                height: activeHighlightRect.height + 4,
              }}
              className="absolute rounded-[4px] bg-indigo-500/20 ring-2 ring-indigo-600/85 shadow-sm"
            />
          )}
        </div>

        {/* Layer 2: Selectable & Interactive PDF.js Text Layer */}
        <div
          ref={textLayerRef}
          onClick={handleLayerClick}
          onMouseUp={handleLayerMouseUp}
          onMouseMove={handleLayerMouseMove}
          onMouseLeave={handleLayerMouseLeave}
          className="textLayer z-[2]"
        />

        {!shouldRender && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-slate-400">
            Page {pageNumber}
          </div>
        )}

        {renderError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-rose-50/95 p-6 text-center z-10">
            <p className="text-sm font-semibold text-rose-800">
              Unable to render page {pageNumber}
            </p>
            <p className="mt-1 text-xs text-rose-600">{renderError}</p>
          </div>
        )}
      </div>
    </div>
  )
}

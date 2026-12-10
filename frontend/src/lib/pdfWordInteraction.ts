import { isDifficultWord } from '@/lib/dictionary'
import { DifficultyThreshold, HighlightMode } from '@/types'

export interface NormalizedRect {
  left: number
  top: number
  width: number
  height: number
}

export interface TextSelectionActionHit {
  text: string
  isCodeLike: boolean
  rect: NormalizedRect
  anchorClientRect: DOMRect
}

export interface WordInteractionHit {
  word: string
  sentence: string
  paragraph: string
  rect: NormalizedRect
  anchorClientRect: DOMRect
}

export interface SearchMatchHit {
  pageNumber: number
  snippet: string
  rects: NormalizedRect[]
}

const WORD_CHAR_RE = /[A-Za-z0-9'\u2019-]/

interface SpanNodeInfo {
  el: HTMLElement
  text: string
  left: number
  top: number
  right: number
  bottom: number
  height: number
}

function collectLayerSpans(textLayerEl: HTMLElement): SpanNodeInfo[] {
  const rawSpans = Array.from(
    textLayerEl.querySelectorAll<HTMLElement>('span:not(.markedContent)')
  )
  const items: SpanNodeInfo[] = []
  for (const el of rawSpans) {
    // Only leaf text spans (avoid parent containers duplicating child text)
    if (el.children.length > 0) continue
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim()
    if (!text) continue
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) continue
    items.push({
      el,
      text,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      height: r.height,
    })
  }
  return items
}

/**
 * Group rendered PDF spans into visual lines and reading-order paragraphs
 * while respecting multi-column horizontal gaps.
 */
function buildVisualParagraphs(
  spans: SpanNodeInfo[]
): Array<{ text: string; spans: SpanNodeInfo[] }> {
  if (spans.length === 0) return []

  // Sort roughly top-to-bottom then left-to-right first to detect columns cleanly
  const sorted = [...spans].sort((a, b) => {
    if (Math.abs(a.top - b.top) <= Math.min(a.height, b.height) * 0.55) {
      return a.left - b.left
    }
    return a.top - b.top
  })

  interface VisualSegment {
    spans: SpanNodeInfo[]
    left: number
    right: number
    top: number
    bottom: number
    height: number
    text: string
  }

  // Group into same-baseline segments, splitting if there is a wide column gap
  const segments: VisualSegment[] = []
  for (const sp of sorted) {
    const prev = segments[segments.length - 1]
    const sameBaseline =
      prev && Math.abs(sp.top - prev.top) <= Math.max(6, Math.min(sp.height, prev.height) * 0.55)
    const columnGap = prev ? sp.left - prev.right : 0

    if (prev && sameBaseline && columnGap < Math.max(42, prev.height * 2.6)) {
      prev.spans.push(sp)
      prev.right = Math.max(prev.right, sp.right)
      prev.top = Math.min(prev.top, sp.top)
      prev.bottom = Math.max(prev.bottom, sp.bottom)
      prev.height = Math.max(prev.height, sp.height)
      const needsSpace = columnGap > Math.max(2, sp.height * 0.16)
      prev.text += (needsSpace ? ' ' : '') + sp.text
    } else {
      segments.push({
        spans: [sp],
        left: sp.left,
        right: sp.right,
        top: sp.top,
        bottom: sp.bottom,
        height: sp.height,
        text: sp.text,
      })
    }
  }

  // Group segments into paragraphs when vertically adjacent and overlapping horizontally
  const paragraphs: Array<{ text: string; spans: SpanNodeInfo[]; box: VisualSegment }> = []
  for (const seg of segments) {
    let attached = false
    // Prefer attaching to the most recent matching column paragraph
    for (let i = paragraphs.length - 1; i >= 0; i--) {
      const p = paragraphs[i]
      const horizOverlap =
        Math.min(p.box.right, seg.right) - Math.max(p.box.left, seg.left) > -24
      const vGap = seg.top - p.box.bottom
      const lineUnit = Math.max(p.box.height, seg.height, 12)
      if (horizOverlap && vGap >= -lineUnit * 0.4 && vGap <= lineUnit * 1.45) {
        p.spans.push(...seg.spans)
        p.text = `${p.text} ${seg.text}`.replace(/\s+/g, ' ').trim()
        p.box.left = Math.min(p.box.left, seg.left)
        p.box.right = Math.max(p.box.right, seg.right)
        p.box.bottom = Math.max(p.box.bottom, seg.bottom)
        attached = true
        break
      }
    }
    if (!attached) {
      paragraphs.push({
        text: seg.text,
        spans: [...seg.spans],
        box: { ...seg },
      })
    }
  }

  return paragraphs.map(({ text, spans: pSpans }) => ({ text, spans: pSpans }))
}

export function extractSentenceAndParagraph(
  textLayerEl: HTMLElement,
  anchorEl: HTMLElement | null,
  word: string
): { sentence: string; paragraph: string } {
  const spans = collectLayerSpans(textLayerEl)
  const paragraphs = buildVisualParagraphs(spans)

  let matchedPara =
    (anchorEl && paragraphs.find((p) => p.spans.some((s) => s.el === anchorEl))?.text) ||
    paragraphs.find((p) => p.text.toLowerCase().includes(word.toLowerCase()))?.text ||
    anchorEl?.textContent ||
    word

  matchedPara = matchedPara.replace(/\s+/g, ' ').trim()
  const sentences = matchedPara.match(/[^.!?]+[.!?]*/g) || [matchedPara]
  const lowered = word.toLowerCase()
  const sentence =
    sentences.find((s) => s.toLowerCase().includes(lowered))?.trim() ||
    matchedPara.slice(0, 260)

  return { sentence, paragraph: matchedPara }
}

function getCaretPosition(
  clientX: number,
  clientY: number
): { node: Text; offset: number } | null {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null
    caretPositionFromPoint?: (
      x: number,
      y: number
    ) => { offsetNode: Node; offset: number } | null
  }

  if (typeof doc.caretRangeFromPoint === 'function') {
    const range = doc.caretRangeFromPoint(clientX, clientY)
    if (range && range.startContainer.nodeType === Node.TEXT_NODE) {
      return { node: range.startContainer as Text, offset: range.startOffset }
    }
  }
  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(clientX, clientY)
    if (pos && pos.offsetNode.nodeType === Node.TEXT_NODE) {
      return { node: pos.offsetNode as Text, offset: pos.offset }
    }
  }
  return null
}

function toRelativeRect(rect: DOMRect, containerRect: DOMRect): NormalizedRect {
  return {
    left: rect.left - containerRect.left,
    top: rect.top - containerRect.top,
    width: rect.width,
    height: rect.height,
  }
}

/**
 * Resolves the clicked/hovered word (or active text selection) inside a PDF.js
 * or OCR text layer without modifying PDF layout or span transforms.
 */
export function resolveWordAtPoint(
  textLayerEl: HTMLElement,
  pageContainerEl: HTMLElement,
  clientX: number,
  clientY: number,
  allowSelection = true
): WordInteractionHit | null {
  const pageRect = pageContainerEl.getBoundingClientRect()

  // 1. Respect intentional drag-selection inside this PDF page if 1-4 words are selected
  if (allowSelection) {
    const sel = window.getSelection()
    if (sel && !sel.isCollapsed && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0)
      if (textLayerEl.contains(range.commonAncestorContainer)) {
        const selectedRaw = sel.toString().replace(/\s+/g, ' ').trim()
        const cleaned = selectedRaw.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '')
        const wordCount = cleaned.split(/\s+/).filter(Boolean).length
        if (cleaned && wordCount >= 1 && wordCount <= 3) {
          const rect = range.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) {
            const anchorEl =
              range.startContainer.nodeType === Node.ELEMENT_NODE
                ? (range.startContainer as HTMLElement)
                : range.startContainer.parentElement
            const { sentence, paragraph } = extractSentenceAndParagraph(
              textLayerEl,
              anchorEl,
              cleaned
            )
            return {
              word: cleaned,
              sentence,
              paragraph,
              rect: toRelativeRect(rect, pageRect),
              anchorClientRect: rect,
            }
          }
        }
      }
    }
  }

  // 2. Locate exact character under cursor via browser caret hit-testing
  const caret = getCaretPosition(clientX, clientY)
  if (!caret || !textLayerEl.contains(caret.node)) return null

  const rawText = caret.node.data || ''
  if (!rawText.trim()) return null

  let idx = Math.min(Math.max(0, caret.offset), Math.max(0, rawText.length - 1))
  if (!WORD_CHAR_RE.test(rawText[idx]) && idx > 0 && WORD_CHAR_RE.test(rawText[idx - 1])) {
    idx -= 1
  }
  if (!WORD_CHAR_RE.test(rawText[idx])) {
    return null
  }

  let start = idx
  let end = idx + 1
  while (start > 0 && WORD_CHAR_RE.test(rawText[start - 1])) start--
  while (end < rawText.length && WORD_CHAR_RE.test(rawText[end])) end++

  const baseRange = document.createRange()
  baseRange.setStart(caret.node, start)
  baseRange.setEnd(caret.node, end)
  const wordClientRect = baseRange.getBoundingClientRect()

  // Reject clicks on blank margins far away from the hit glyph
  const pad = 8
  if (
    clientX < wordClientRect.left - pad ||
    clientX > wordClientRect.right + pad ||
    clientY < wordClientRect.top - pad ||
    clientY > wordClientRect.bottom + pad
  ) {
    return null
  }

  let word = rawText.slice(start, end)
  let unionLeft = wordClientRect.left
  let unionTop = wordClientRect.top
  let unionRight = wordClientRect.right
  let unionBottom = wordClientRect.bottom

  // Bridge split PDF text spans when a single word was split for kerning (e.g. "remark" + "able")
  const parentSpan = caret.node.parentElement
  if (parentSpan) {
    if (start === 0) {
      const prevSpan = parentSpan.previousElementSibling as HTMLElement | null
      if (prevSpan && !prevSpan.classList.contains('markedContent')) {
        const prevText = prevSpan.textContent || ''
        const prevRect = prevSpan.getBoundingClientRect()
        const tailMatch = prevText.match(/[A-Za-z0-9'\u2019-]+$/)
        const sameLine = Math.abs(prevRect.top - wordClientRect.top) < 6
        const smallGap = wordClientRect.left - prevRect.right < 3.5
        if (tailMatch && sameLine && smallGap && !/\s$/.test(prevText)) {
          word = `${tailMatch[0]}${word}`
          unionLeft = Math.min(unionLeft, prevRect.left)
          unionTop = Math.min(unionTop, prevRect.top)
          unionRight = Math.max(unionRight, prevRect.right)
          unionBottom = Math.max(unionBottom, prevRect.bottom)
        }
      }
    }
    if (end === rawText.length) {
      const nextSpan = parentSpan.nextElementSibling as HTMLElement | null
      if (nextSpan && !nextSpan.classList.contains('markedContent')) {
        const nextText = nextSpan.textContent || ''
        const nextRect = nextSpan.getBoundingClientRect()
        const headMatch = nextText.match(/^[A-Za-z0-9'\u2019-]+/)
        const sameLine = Math.abs(nextRect.top - wordClientRect.top) < 6
        const smallGap = nextRect.left - wordClientRect.right < 3.5
        if (headMatch && sameLine && smallGap && !/^\s/.test(nextText)) {
          word = `${word}${headMatch[0]}`
          unionLeft = Math.min(unionLeft, nextRect.left)
          unionTop = Math.min(unionTop, nextRect.top)
          unionRight = Math.max(unionRight, nextRect.right)
          unionBottom = Math.max(unionBottom, nextRect.bottom)
        }
      }
    }
  }

  const cleaned = word.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '')
  if (!cleaned || cleaned.length < 2 || /^\d+$/.test(cleaned)) {
    return null
  }

  const mergedRect = new DOMRect(
    unionLeft,
    unionTop,
    Math.max(4, unionRight - unionLeft),
    Math.max(4, unionBottom - unionTop)
  )

  const { sentence, paragraph } = extractSentenceAndParagraph(
    textLayerEl,
    parentSpan,
    cleaned
  )

  return {
    word: cleaned,
    sentence,
    paragraph,
    rect: toRelativeRect(mergedRect, pageRect),
    anchorClientRect: mergedRect,
  }
}

/**
 * Computes highlight rectangles in Layer 3 for search queries inside the PDF TextLayer.
 */
export function findSearchRectsInLayer(
  textLayerEl: HTMLElement,
  pageContainerEl: HTMLElement,
  query: string
): NormalizedRect[] {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return []

  const pageRect = pageContainerEl.getBoundingClientRect()
  const rects: NormalizedRect[] = []
  const walker = document.createTreeWalker(textLayerEl, NodeFilter.SHOW_TEXT)
  let node: Node | null = walker.nextNode()

  while (node) {
    const textNode = node as Text
    const text = textNode.data || ''
    const lower = text.toLowerCase()
    let searchFrom = 0

    while (searchFrom < lower.length) {
      const idx = lower.indexOf(needle, searchFrom)
      if (idx === -1) break
      const range = document.createRange()
      range.setStart(textNode, idx)
      range.setEnd(textNode, idx + needle.length)
      for (const r of Array.from(range.getClientRects())) {
        if (r.width > 0 && r.height > 0) {
          rects.push(toRelativeRect(r, pageRect))
        }
      }
      searchFrom = idx + needle.length
    }
    node = walker.nextNode()
  }

  return rects
}

export interface HighlightedWordRect extends NormalizedRect {
  kind: 'saved' | 'recent' | 'unknown'
}

/**
 * Extracts multi-word phrase or code block selection inside the PDF TextLayer
 * for the floating labeled AI Quick-Actions pill.
 */
export function resolveTextSelectionInLayer(
  textLayerEl: HTMLElement,
  pageContainerEl: HTMLElement
): TextSelectionActionHit | null {
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null
  const range = sel.getRangeAt(0)
  if (!textLayerEl.contains(range.commonAncestorContainer)) return null

  const selectedRaw = sel.toString().replace(/\s+/g, ' ').trim()
  if (selectedRaw.length < 3) return null

  const words = selectedRaw.split(/\s+/).filter(Boolean)
  const isCodeLike = /[{};=()<>_[\]`]|def\s|class\s|const\s|function\s|import\s/.test(
    selectedRaw
  )
  // Trigger multi-word/code bar when >1 word or >=14 chars or containing code syntax
  if (words.length <= 1 && selectedRaw.length < 14 && !isCodeLike) {
    return null
  }

  const rect = range.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null

  const pageRect = pageContainerEl.getBoundingClientRect()
  return {
    text: selectedRaw.slice(0, 1400),
    isCodeLike,
    rect: toRelativeRect(rect, pageRect),
    anchorClientRect: rect,
  }
}

/**
 * Finds bounding boxes for:
 * - Saved vocabulary words (solid underline)
 * - Recently looked-up words (soft background highlight)
 * - Difficult CEFR-threshold words (dotted underline when enabled)
 */
export function findHighlightedWordRectsInLayer(
  textLayerEl: HTMLElement,
  pageContainerEl: HTMLElement,
  savedWordsLower: Set<string>,
  recentWordsLower: Set<string>,
  highlightMode: HighlightMode,
  difficultyThreshold: DifficultyThreshold
): HighlightedWordRect[] {
  const showDifficult = highlightMode === 'difficult'
  if (!showDifficult && savedWordsLower.size === 0 && recentWordsLower.size === 0) {
    return []
  }

  const pageRect = pageContainerEl.getBoundingClientRect()
  const results: HighlightedWordRect[] = []
  const walker = document.createTreeWalker(textLayerEl, NodeFilter.SHOW_TEXT)
  let node: Node | null = walker.nextNode()
  const wordRe = /[A-Za-z]{4,}/g

  while (node && results.length < 140) {
    const textNode = node as Text
    const data = textNode.data || ''
    wordRe.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = wordRe.exec(data)) !== null) {
      const token = match[0]
      const lower = token.toLowerCase()
      const isSaved = savedWordsLower.has(lower)
      const isRecent = !isSaved && recentWordsLower.has(lower)
      const isUnknown =
        !isSaved && !isRecent && showDifficult && isDifficultWord(token, difficultyThreshold)

      if (!isSaved && !isRecent && !isUnknown) continue

      const range = document.createRange()
      range.setStart(textNode, match.index)
      range.setEnd(textNode, match.index + token.length)
      for (const r of Array.from(range.getClientRects())) {
        if (r.width > 0 && r.height > 0) {
          results.push({
            ...toRelativeRect(r, pageRect),
            kind: isSaved ? 'saved' : isRecent ? 'recent' : 'unknown',
          })
        }
      }
      if (results.length >= 140) break
    }
    node = walker.nextNode()
  }

  return results
}

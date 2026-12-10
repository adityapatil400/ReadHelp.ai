import { pdfjsLib } from '@/lib/pdfWorker'
import { BookPage } from '@/types'

export interface LocalPdfExtractionResult {
  title: string
  author: string
  totalPages: number
  pages: BookPage[]
  coverThumbnail?: string
}

export async function extractPdfLocally(
  file: File,
  onProgress?: (percent: number) => void
): Promise<LocalPdfExtractionResult> {
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise

  const metadata = await pdf.getMetadata().catch(() => null)
  const info = (metadata?.info || {}) as Record<string, string | undefined>

  const title =
    info.Title?.trim() ||
    file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() ||
    'Untitled Book'
  const author = info.Author?.trim() || 'Unknown Author'

  let coverThumbnail: string | undefined
  try {
    const firstPage = await pdf.getPage(1)
    const viewport = firstPage.getViewport({ scale: 0.45 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    if (ctx) {
      await firstPage.render({ canvasContext: ctx, viewport }).promise
      coverThumbnail = canvas.toDataURL('image/jpeg', 0.78)
    }
  } catch {
    coverThumbnail = undefined
  }

  const pages: BookPage[] = []
  const totalPages = pdf.numPages

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const strings: string[] = []
    let lastY: number | null = null

    for (const item of textContent.items) {
      if (!('str' in item)) continue
      const y = Array.isArray(item.transform) ? item.transform[5] : null
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 14) {
        strings.push('\n')
      } else if (strings.length > 0 && !strings[strings.length - 1].endsWith('\n')) {
        strings.push(' ')
      }
      strings.push(item.str)
      if (y !== null) lastY = y
    }

    const rawText = strings
      .join('')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

    const cleanedText =
      rawText || `[Page ${i} contains scanned imagery or no extractable text.]`

    pages.push({
      pageNumber: i,
      text: cleanedText,
      wordCount: cleanedText.split(/\s+/).filter(Boolean).length,
    })

    if (onProgress) {
      onProgress(Math.round((i / totalPages) * 100))
    }
  }

  return {
    title,
    author,
    totalPages,
    pages,
    coverThumbnail,
  }
}

export async function renderPdfPreviewDataUrl(file: File): Promise<string | undefined> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
    const firstPage = await pdf.getPage(1)
    const viewport = firstPage.getViewport({ scale: 0.6 })
    const canvas = document.createElement('canvas')
    canvas.width = viewport.width
    canvas.height = viewport.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return undefined
    await firstPage.render({ canvasContext: ctx, viewport }).promise
    return canvas.toDataURL('image/jpeg', 0.8)
  } catch {
    return undefined
  }
}

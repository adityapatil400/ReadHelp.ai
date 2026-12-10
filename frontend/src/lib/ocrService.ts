export interface OcrWordBox {
  text: string
  x0: number
  y0: number
  x1: number
  y1: number
  confidence: number
}

export interface OcrPageResult {
  words: OcrWordBox[]
  fullText: string
  canvasWidth: number
  canvasHeight: number
}

type TesseractWorkerInstance = {
  recognize: (image: HTMLCanvasElement) => Promise<{
    data: {
      text: string
      words?: Array<{
        text: string
        confidence: number
        bbox: { x0: number; y0: number; x1: number; y1: number }
      }>
    }
  }>
  terminate: () => Promise<void>
}

let workerPromise: Promise<TesseractWorkerInstance> | null = null

async function getOcrWorker(): Promise<TesseractWorkerInstance> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker('eng')
      return worker as unknown as TesseractWorkerInstance
    })()
  }
  return workerPromise
}

/**
 * Runs client-side Tesseract OCR on an existing rendered PDF canvas image
 * without altering the underlying scanned page visual.
 */
export async function recognizeScannedCanvas(canvas: HTMLCanvasElement): Promise<OcrPageResult> {
  const worker = await getOcrWorker()
  const { data } = await worker.recognize(canvas)

  const words: OcrWordBox[] = (data.words || [])
    .filter((w) => w.confidence >= 40 && w.text.trim().length > 0)
    .map((w) => ({
      text: w.text.trim(),
      x0: w.bbox.x0,
      y0: w.bbox.y0,
      x1: w.bbox.x1,
      y1: w.bbox.y1,
      confidence: w.confidence,
    }))

  return {
    words,
    fullText: (data.text || '').trim(),
    canvasWidth: canvas.width,
    canvasHeight: canvas.height,
  }
}

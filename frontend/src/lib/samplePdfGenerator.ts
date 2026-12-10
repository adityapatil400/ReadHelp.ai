import { Book } from '@/types'

function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, (ch) => {
      if (ch === '—' || ch === '–') return '-'
      if (ch === '’' || ch === '‘') return "'"
      if (ch === '“' || ch === '”') return '"'
      return ' '
    })
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapLine(text: string, maxChars = 76): string[] {
  const words = text.trim().split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const w of words) {
    if (!current) {
      current = w
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`
    } else {
      lines.push(current)
      current = w
    }
  }
  if (current) lines.push(current)
  return lines
}

/**
 * Generates a valid multi-page PDF binary in memory for the built-in Sample Book
 * so even the sample book renders natively inside the PDF.js Canvas + TextLayer viewer.
 */
export function buildSampleBookPdfBytes(book: Book): Uint8Array {
  const pageCount = Math.max(1, book.pages.length)
  // Object IDs: 1 = Catalog, 2 = Pages, 3 = Font Regular, 4 = Font Bold
  // Each page uses 2 objects: Page (5 + i*2) and Content stream (6 + i*2)
  const objects: string[] = []
  const pageIds: number[] = []

  for (let i = 0; i < pageCount; i++) {
    pageIds.push(5 + i * 2)
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`
  )
  objects.push(
    '3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>\nendobj\n'
  )
  objects.push(
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n'
  )

  for (let i = 0; i < pageCount; i++) {
    const pageObjId = 5 + i * 2
    const contentObjId = 6 + i * 2
    const pageData = book.pages[i]
    const rawLines = (pageData?.text || '').split(/\n+/)
    const titleLine = rawLines[0] || `Chapter ${i + 1}`
    const bodyParagraphs = rawLines.slice(1)

    const streamOps: string[] = []
    // Header running line
    streamOps.push('BT')
    streamOps.push('/F2 9 Tf')
    streamOps.push('0.45 0.45 0.52 rg')
    streamOps.push(`72 752 Td (${escapePdfText(book.title)} — ${escapePdfText(book.author)}) Tj`)
    streamOps.push('ET')

    // Subtle divider rule
    streamOps.push('0.85 0.87 0.92 RG 0.8 w 72 742 m 540 742 l S')

    // Chapter heading
    let y = 708
    streamOps.push('BT')
    streamOps.push('/F2 17 Tf')
    streamOps.push('0.08 0.11 0.18 rg')
    streamOps.push(`72 ${y} Td (${escapePdfText(titleLine)}) Tj`)
    streamOps.push('ET')
    y -= 30

    // Body paragraphs in Times-Roman
    streamOps.push('0.12 0.15 0.22 rg')
    for (const para of bodyParagraphs) {
      const wrapped = wrapLine(para, 78)
      for (const line of wrapped) {
        if (y < 76) break
        streamOps.push(`BT /F1 12 Tf 72 ${y} Td (${escapePdfText(line)}) Tj ET`)
        y -= 19
      }
      y -= 10
    }

    // Footer page number
    streamOps.push('BT')
    streamOps.push('/F2 9 Tf')
    streamOps.push('0.45 0.45 0.52 rg')
    streamOps.push(`292 42 Td (Page ${i + 1} of ${pageCount}) Tj`)
    streamOps.push('ET')

    const streamStr = streamOps.join('\n')
    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    )
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream\nendobj\n`
    )
  }

  let pdf = '%PDF-1.4\n'
  const offsets: number[] = [0]
  for (const obj of objects) {
    offsets.push(pdf.length)
    pdf += obj
  }
  const xrefStart = pdf.length
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  const encoder = new TextEncoder()
  return encoder.encode(pdf)
}

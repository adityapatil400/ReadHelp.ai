import React, { useRef, useState } from 'react'
import { CheckCircle2, FileText, Loader2, UploadCloud, AlertCircle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { useApp } from '@/context/AppContext'
import { renderPdfPreviewDataUrl } from '@/lib/pdfLocal'
import { Book } from '@/types'

interface PdfUploadModalProps {
  open: boolean
  onClose: () => void
  onUploaded?: (book: Book) => void
}

export function PdfUploadModal({ open, onClose, onUploaded }: PdfUploadModalProps) {
  const { uploadPdfBook } = useApp()
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resetState = () => {
    setSelectedFile(null)
    setPreviewUrl(undefined)
    setProgress(0)
    setUploading(false)
    setError(null)
  }

  const handleClose = () => {
    if (uploading) return
    resetState()
    onClose()
  }

  const validateAndSelectFile = async (file: File) => {
    setError(null)
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    if (!isPdf) {
      setError('Invalid file type. Please choose a valid English PDF (.pdf) book.')
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File size exceeds the 50 MB maximum limit.')
      return
    }
    setSelectedFile(file)
    const preview = await renderPdfPreviewDataUrl(file)
    setPreviewUrl(preview)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void validateAndSelectFile(file)
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    setUploading(true)
    setError(null)
    setProgress(5)
    try {
      const book = await uploadPdfBook(selectedFile, (pct) => setProgress(pct))
      resetState()
      onClose()
      onUploaded?.(book)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process PDF file.')
      setUploading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Upload English PDF Book"
      description="Extract readable text, build AI search chunks, and start learning every word."
    >
      <div className="space-y-4">
        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition ${
            dragActive
              ? 'border-indigo-500 bg-indigo-50/60'
              : 'border-slate-200 bg-slate-50/60 hover:border-indigo-300'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void validateAndSelectFile(file)
            }}
          />

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Drag & drop your PDF book here
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports English PDF documents up to 50 MB
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            Browse Files
          </Button>
        </div>

        {selectedFile && (
          <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="PDF page 1 preview"
                className="h-16 w-12 rounded-md border border-slate-200 object-cover shrink-0"
              />
            ) : (
              <div className="flex h-16 w-12 items-center justify-center rounded-md bg-indigo-50 text-indigo-600 shrink-0">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">
                {selectedFile.name}
              </p>
              <p className="text-xs text-slate-500">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • PDF Validated
              </p>
              {uploading && (
                <div className="mt-2 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-indigo-600">
                    Extracting text & preparing reader… {progress}%
                  </p>
                </div>
              )}
            </div>
            {!uploading && <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={handleClose} disabled={uploading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!selectedFile || uploading}>
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {uploading ? 'Processing PDF…' : 'Add to Library'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

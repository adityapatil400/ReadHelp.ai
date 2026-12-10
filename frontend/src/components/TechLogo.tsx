import React from 'react'
import {
  Bot,
  BookOpen,
  Cpu,
  Database,
  FileText,
  HardDrive,
  Layers,
  Mic,
  Package,
  ScanText,
  Search,
  Sparkles,
  Terminal,
  Volume2,
  Workflow,
} from 'lucide-react'

export type TechIconKey =
  | 'react'
  | 'typescript'
  | 'vite'
  | 'tailwind'
  | 'router'
  | 'shadcn'
  | 'lucide'
  | 'markdown'
  | 'python'
  | 'fastapi'
  | 'uvicorn'
  | 'pydantic'
  | 'sqlalchemy'
  | 'groq'
  | 'llm'
  | 'langchain'
  | 'chromadb'
  | 'transformers'
  | 'rag'
  | 'pdfjs'
  | 'pymupdf'
  | 'tesseract'
  | 'webspeech'
  | 'sqlite'
  | 'postgres'
  | 'indexeddb'
  | 'filestorage'
  | 'npm'
  | 'venv'
  | 'typecheck'

interface TechLogoProps {
  icon: TechIconKey
  className?: string
}

export const TechLogo: React.FC<TechLogoProps> = ({ icon, className = 'h-5 w-5' }) => {
  switch (icon) {
    case 'react':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#06B6D4" />
          <ellipse cx="12" cy="12" rx="10" ry="4.2" stroke="#06B6D4" strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.2"
            transform="rotate(60 12 12)"
            stroke="#06B6D4"
            strokeWidth="1.5"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="10"
            ry="4.2"
            transform="rotate(120 12 12)"
            stroke="#06B6D4"
            strokeWidth="1.5"
          />
        </svg>
      )
    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#2563EB" />
          <text
            x="12"
            y="16.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="10.5"
            fontWeight="800"
            fontFamily="system-ui, sans-serif"
          >
            TS
          </text>
        </svg>
      )
    case 'vite':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M21 4L12 21L3 4L12 7.2L21 4Z" stroke="#7C3AED" strokeWidth="1.8" fill="#EDE9FE" />
          <path d="M13.5 3.5L9.5 11.5H13L10.8 18.5" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'tailwind':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 9.5C7.3 6.8 9.1 5.5 12 5.5C15.8 5.5 16.5 8.3 18.4 8.8C19.6 9.1 20.7 8.6 21.5 7.5C20.7 10.2 18.9 11.5 16 11.5C12.2 11.5 11.5 8.7 9.6 8.2C8.4 7.9 7.3 8.4 6.5 9.5ZM2.5 15.5C3.3 12.8 5.1 11.5 8 11.5C11.8 11.5 12.5 14.3 14.4 14.8C15.6 15.1 16.7 14.6 17.5 13.5C16.7 16.2 14.9 17.5 12 17.5C8.2 17.5 7.5 14.7 5.6 14.2C4.4 13.9 3.3 14.4 2.5 15.5Z"
            fill="#0EA5E9"
          />
        </svg>
      )
    case 'fastapi':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#059669" />
          <path
            d="M13.2 5.5L7.8 13H12L10.8 18.5L16.2 11H12L13.2 5.5Z"
            fill="#FFFFFF"
          />
        </svg>
      )
    case 'python':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path
            d="M11.8 3C8.5 3 8.8 4.4 8.8 4.4V6.4H12.2V7.2H7.2C7.2 7.2 4.5 6.9 4.5 10.4C4.5 13.9 6.8 13.7 6.8 13.7H8.2V11.8C8.2 11.8 8.1 9.5 10.4 9.5H14C14 9.5 15.8 9.5 15.8 7.7V4.8C15.8 4.8 16.1 3 11.8 3Z"
            fill="#2563EB"
          />
          <path
            d="M12.2 21C15.5 21 15.2 19.6 15.2 19.6V17.6H11.8V16.8H16.8C16.8 16.8 19.5 17.1 19.5 13.6C19.5 10.1 17.2 10.3 17.2 10.3H15.8V12.2C15.8 12.2 15.9 14.5 13.6 14.5H10C10 14.5 8.2 14.5 8.2 16.3V19.2C8.2 19.2 7.9 21 12.2 21Z"
            fill="#F59E0B"
          />
        </svg>
      )
    case 'groq':
      return <Sparkles className={`${className} text-orange-600`} />
    case 'llm':
      return <Bot className={`${className} text-indigo-600`} />
    case 'langchain':
      return <Workflow className={`${className} text-emerald-600`} />
    case 'chromadb':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="9.5" cy="12" r="5.5" fill="#F59E0B" fillOpacity="0.85" />
          <circle cx="14.5" cy="12" r="5.5" fill="#4F46E5" fillOpacity="0.78" />
        </svg>
      )
    case 'transformers':
      return <Cpu className={`${className} text-violet-600`} />
    case 'rag':
      return <Search className={`${className} text-indigo-600`} />
    case 'pdfjs':
      return <BookOpen className={`${className} text-rose-600`} />
    case 'pymupdf':
      return <FileText className={`${className} text-amber-600`} />
    case 'tesseract':
      return <ScanText className={`${className} text-teal-600`} />
    case 'webspeech':
      return <Volume2 className={`${className} text-purple-600`} />
    case 'sqlite':
      return <Database className={`${className} text-sky-600`} />
    case 'postgres':
      return <Database className={`${className} text-blue-700`} />
    case 'indexeddb':
      return <HardDrive className={`${className} text-indigo-600`} />
    case 'filestorage':
      return <HardDrive className={`${className} text-slate-600`} />
    case 'router':
      return <Workflow className={`${className} text-rose-500`} />
    case 'shadcn':
      return <Layers className={`${className} text-slate-800`} />
    case 'lucide':
      return <Sparkles className={`${className} text-pink-600`} />
    case 'markdown':
      return <FileText className={`${className} text-slate-700`} />
    case 'uvicorn':
      return <Mic className={`${className} text-emerald-600`} />
    case 'pydantic':
      return <Layers className={`${className} text-pink-600`} />
    case 'sqlalchemy':
      return <Database className={`${className} text-red-600`} />
    case 'npm':
      return <Package className={`${className} text-red-600`} />
    case 'venv':
      return <Terminal className={`${className} text-slate-700`} />
    case 'typecheck':
      return <Cpu className={`${className} text-blue-600`} />
  }
}

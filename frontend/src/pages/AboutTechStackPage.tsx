import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  FileText,
  Layers,
  Sparkles,
  User,
} from 'lucide-react'
import { BrandLogo } from '@/components/BrandLogo'
import { TechLogo } from '@/components/TechLogo'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Input'
import {
  MAIN_FEATURES,
  TECH_CATEGORIES,
  TECHNOLOGIES,
  TechCategoryId,
} from '@/data/techStack'
import { cn } from '@/lib/utils'

export function AboutTechStackPage() {
  const navigate = useNavigate()
  const [selectedCategory, setSelectedCategory] = useState<'all' | TechCategoryId>('all')

  const visibleCategories = useMemo(() => {
    if (selectedCategory === 'all') return TECH_CATEGORIES
    return TECH_CATEGORIES.filter((c) => c.id === selectedCategory)
  }, [selectedCategory])

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-8">
      {/* 1. About ReadHelp.ai Overview */}
      <Card className="overflow-hidden border-slate-200/90 bg-gradient-to-br from-white via-indigo-50/35 to-purple-50/40">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <BrandLogo size="md" />
              <Badge variant="indigo">About ReadHelp.ai</Badge>
            </div>
            <p className="text-base font-semibold text-indigo-700">
              &ldquo;Read English. Understand Every Word. Learn at Your Own Pace.&rdquo;
            </p>
            <p className="text-sm leading-relaxed text-slate-600">
              ReadHelp.ai is an AI-powered English reading companion that helps users improve their
              English through interactive PDF reading, word meanings, native-language translations,
              listening assistance, and an intelligent AI tutor.
            </p>
          </div>

          {/* Main Features Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Main Features Implemented
              </h2>
              <Button size="sm" variant="outline" onClick={() => navigate('/read')}>
                Open Read Mode
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MAIN_FEATURES.map((feat) => (
                <button
                  key={feat.title}
                  type="button"
                  onClick={() => navigate(feat.route)}
                  className="group rounded-xl border border-slate-200/80 bg-white/90 p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 group-hover:text-indigo-700">
                      {feat.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition-colors group-hover:text-indigo-600" />
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    {feat.description}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Technology Stack Heading & Category Filter */}
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Powered by Modern Technologies
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
              ReadHelp.ai combines modern web technologies, artificial intelligence, and intelligent
              document processing to deliver a better English reading and learning experience.
            </p>
          </div>
          <Badge variant="purple" className="w-fit">
            {TECHNOLOGIES.length} Verified Technologies
          </Badge>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
              selectedCategory === 'all'
                ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            )}
          >
            All Categories ({TECHNOLOGIES.length})
          </button>
          {TECH_CATEGORIES.map((cat) => {
            const count = TECHNOLOGIES.filter((t) => t.category === cat.id).length
            const active = selectedCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                {cat.title} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. Technology Categories & Cards */}
      <div className="space-y-7">
        {visibleCategories.map((cat) => {
          const items = TECHNOLOGIES.filter((t) => t.category === cat.id)
          return (
            <section key={cat.id} className="space-y-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{cat.title}</h2>
                <p className="text-xs text-slate-500">{cat.subtitle}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((tech) => (
                  <Card
                    key={tech.id}
                    className="group flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                  >
                    <CardContent className="p-5 space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
                              tech.accentBg
                            )}
                          >
                            <TechLogo icon={tech.icon} className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="truncate text-sm font-bold text-slate-900">
                              {tech.name}
                            </h3>
                            <p className="text-[11px] font-medium text-slate-500">
                              {tech.categoryLabel}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant={tech.status === 'Implemented' ? 'emerald' : 'indigo'}
                          className="shrink-0 text-[10px]"
                        >
                          {tech.status}
                        </Badge>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600">
                        {tech.description}
                      </p>

                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <span className="truncate rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                          {tech.versionOrDetail}
                        </span>
                        <a
                          href={tech.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline shrink-0"
                        >
                          Docs
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )
        })}
      </div>

      {/* 4. Visual Application Architecture Diagram */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Layers className="h-5 w-5 text-indigo-600" />
            Application Architecture
          </CardTitle>
          <CardDescription>
            How the browser PDF.js viewer, FastAPI API, ChromaDB vector search, and Groq LLM work
            together inside ReadHelp.ai.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:p-6">
            <div className="mx-auto flex max-w-4xl flex-col items-center gap-3">
              {/* Step 1: User */}
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 shadow-sm">
                <User className="h-4 w-4 text-indigo-600" />
                <span className="text-sm font-semibold text-slate-900">
                  Learner (Upload PDF • Click Words • Listen • Ask AI Tutor)
                </span>
              </div>

              <ArrowDown className="h-4 w-4 text-indigo-500" />

              {/* Step 2: Frontend */}
              <div className="w-full rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-center shadow-sm">
                <p className="text-sm font-bold text-indigo-950">
                  React 18 + TypeScript + Vite Frontend
                </p>
                <p className="mt-1 text-xs text-indigo-800">
                  PDF.js Canvas &amp; TextLayer • Tesseract.js OCR • Web Speech API TTS •
                  React Markdown + GFM • IndexedDB Offline Cache
                </p>
              </div>

              <div className="flex flex-col items-center gap-0.5">
                <ArrowDown className="h-4 w-4 text-indigo-500" />
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
                  REST JSON &amp; SSE Streaming (/api/*)
                </span>
                <ArrowDown className="h-4 w-4 text-indigo-500" />
              </div>

              {/* Step 3: Backend */}
              <div className="w-full rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center shadow-sm">
                <p className="text-sm font-bold text-emerald-950">
                  Python + FastAPI + Uvicorn Backend
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  Pydantic DTO Validation • Original PDF Streaming (/api/books/&#123;id&#125;/file) •
                  SQLAlchemy ORM
                </p>
              </div>

              <ArrowDown className="h-4 w-4 text-indigo-500" />

              {/* Step 4: Four Coordinated Engines */}
              <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <FileText className="h-4 w-4 text-rose-600" />
                    PDF Processing
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    Mozilla PDF.js (original rendering) + PyMuPDF (text extraction) + Tesseract.js
                    (scanned OCR)
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Sparkles className="h-4 w-4 text-orange-600" />
                    AI Dictionary
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    Groq API (openai/gpt-oss-20b) explains words in sentence &amp; paragraph context
                    + SQLite cache
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Bot className="h-4 w-4 text-indigo-600" />
                    AI Tutor + Chunking
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    LangChain RecursiveCharacterTextSplitter + Groq SSE streaming with grounded page
                    citations
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Database className="h-4 w-4 text-amber-600" />
                    Vector &amp; Data Layer
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                    ChromaDB (all-MiniLM-L6-v2 cosine RAG) + SQLite / PostgreSQL-ready + IndexedDB
                  </p>
                </div>
              </div>

              <ArrowDown className="h-4 w-4 text-indigo-500" />

              {/* Step 5: Response */}
              <div className="w-full rounded-xl border border-purple-200 bg-purple-50/70 p-3.5 text-center shadow-sm">
                <p className="text-xs font-semibold text-purple-950">
                  Response to User: Authentic Original PDF Page + Word Highlight + Marathi/Hindi
                  Meaning + Formatted Markdown AI Tutor Answer
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 5. Implemented vs Production-Ready / Planned Distinction */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Currently Implemented &amp; Active
            </CardTitle>
            <CardDescription>
              Verified directly in the current ReadHelp.ai frontend, backend, and runtime.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <p>• Original PDF rendering &amp; word selection via PDF.js Canvas + TextLayer</p>
            <p>• Client-side scanned PDF OCR via Tesseract.js WebAssembly</p>
            <p>• Context-aware AI Dictionary &amp; streaming AI Tutor via Groq API</p>
            <p>• ChromaDB RAG with LangChain text splitting &amp; Sentence Transformers</p>
            <p>• SQLite persistence (`readhelp.db`), local PDF storage &amp; browser IndexedDB cache</p>
            <p>• Listening Mode narration via browser Web Speech API (`SpeechSynthesis`)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Cpu className="h-4 w-4 text-blue-600" />
              Production Options &amp; Optional Extensions
            </CardTitle>
            <CardDescription>
              Drivers already configured for deployment scaling, or optional future enhancements.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <p>
              • <span className="font-semibold text-slate-800">PostgreSQL (Driver Ready):</span>{' '}
              `psycopg2-binary` and SQLAlchemy URL configuration are included in `requirements.txt`
              and `.env.example` when deploying beyond local SQLite.
            </p>
            <p>
              • <span className="font-semibold text-slate-800">Not Currently Used:</span> No external
              auth providers (authentication was intentionally removed for direct dashboard access)
              and no cloud object bucket yet—PDFs live cleanly in `backend/storage/uploads/` and
              IndexedDB.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

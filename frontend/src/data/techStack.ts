import { TechIconKey } from '@/components/TechLogo'

export type TechCategoryId =
  | 'frontend'
  | 'backend'
  | 'ai'
  | 'rag'
  | 'pdf'
  | 'tts'
  | 'database'
  | 'tooling'

export type ImplementationStatus = 'Implemented' | 'Production Driver Ready'

export interface TechnologyItem {
  id: string
  name: string
  category: TechCategoryId
  categoryLabel: string
  versionOrDetail: string
  description: string
  usedIn: string
  docsUrl: string
  icon: TechIconKey
  accentBg: string
  status: ImplementationStatus
}

export interface TechCategoryMeta {
  id: TechCategoryId
  title: string
  subtitle: string
}

export const TECH_CATEGORIES: TechCategoryMeta[] = [
  {
    id: 'frontend',
    title: 'Frontend Development',
    subtitle: 'Interactive reading workspace, responsive layout, Markdown rendering, and PWA support.',
  },
  {
    id: 'backend',
    title: 'Backend Development',
    subtitle: 'High-speed REST endpoints, multipart PDF uploads, streaming SSE responses, and validation.',
  },
  {
    id: 'ai',
    title: 'Artificial Intelligence',
    subtitle: 'Context-aware dictionary explanations, multilingual meanings, and streaming AI Tutor.',
  },
  {
    id: 'rag',
    title: 'Retrieval-Augmented Generation (RAG)',
    subtitle: 'Semantic chunking, vector embeddings, hybrid filtering, and grounded page citations.',
  },
  {
    id: 'pdf',
    title: 'PDF Processing & OCR',
    subtitle: 'Original PDF canvas preservation with selectable word overlay and scanned-page OCR.',
  },
  {
    id: 'tts',
    title: 'Text-to-Speech',
    subtitle: 'Browser-native pronunciation and synchronized sentence/word playback in Listening Mode.',
  },
  {
    id: 'database',
    title: 'Database & Storage',
    subtitle: 'Relational persistence, offline binary caching in browser, and local PDF storage.',
  },
  {
    id: 'tooling',
    title: 'Development & Build Tools',
    subtitle: 'Package management, virtual environment isolation, and static type checking.',
  },
]

export const TECHNOLOGIES: TechnologyItem[] = [
  // Frontend Development
  {
    id: 'react',
    name: 'React',
    category: 'frontend',
    categoryLabel: 'Frontend Framework',
    versionOrDetail: 'v18.3',
    description:
      'Used to build the interactive user interface, split-pane reader workspace, and reusable application components.',
    usedIn: 'frontend/src/pages/* & components/*',
    docsUrl: 'https://react.dev/',
    icon: 'react',
    accentBg: 'bg-cyan-50 border-cyan-100',
    status: 'Implemented',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'frontend',
    categoryLabel: 'Language',
    versionOrDetail: 'v5.6',
    description:
      'Provides end-to-end static type safety across book models, PDF viewer props, dictionary responses, and API calls.',
    usedIn: 'frontend/src/types/index.ts',
    docsUrl: 'https://www.typescriptlang.org/docs/',
    icon: 'typescript',
    accentBg: 'bg-blue-50 border-blue-100',
    status: 'Implemented',
  },
  {
    id: 'vite',
    name: 'Vite + PWA',
    category: 'frontend',
    categoryLabel: 'Build Tool & PWA',
    versionOrDetail: 'vite 6.0 / vite-plugin-pwa',
    description:
      'Powers instant local development with /api proxying, fast production builds, and installable offline Workbox caching.',
    usedIn: 'frontend/vite.config.ts',
    docsUrl: 'https://vite.dev/',
    icon: 'vite',
    accentBg: 'bg-violet-50 border-violet-100',
    status: 'Implemented',
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    category: 'frontend',
    categoryLabel: 'Styling System',
    versionOrDetail: 'v3.4',
    description:
      'Delivers the consistent indigo/slate palette, responsive grids, reading surround themes, and card spacing.',
    usedIn: 'frontend/src/index.css',
    docsUrl: 'https://tailwindcss.com/docs',
    icon: 'tailwind',
    accentBg: 'bg-sky-50 border-sky-100',
    status: 'Implemented',
  },
  {
    id: 'shadcn-style',
    name: 'shadcn/ui Component Patterns',
    category: 'frontend',
    categoryLabel: 'UI Primitives',
    versionOrDetail: 'cva + tailwind-merge',
    description:
      'Reusable accessible Button, Card, Badge, Input, and Modal components built using class-variance-authority and tailwind-merge.',
    usedIn: 'frontend/src/components/ui/*',
    docsUrl: 'https://ui.shadcn.com/docs',
    icon: 'shadcn',
    accentBg: 'bg-slate-100 border-slate-200',
    status: 'Implemented',
  },
  {
    id: 'lucide-react',
    name: 'Lucide React',
    category: 'frontend',
    categoryLabel: 'Icon Library',
    versionOrDetail: 'v0.460',
    description:
      'Provides crisp vector icons across sidebar navigation, PDF viewer toolbar, audio controls, and flashcards.',
    usedIn: 'frontend/src/components/*',
    docsUrl: 'https://lucide.dev/guide/packages/lucide-react',
    icon: 'lucide',
    accentBg: 'bg-pink-50 border-pink-100',
    status: 'Implemented',
  },
  {
    id: 'react-router',
    name: 'React Router',
    category: 'frontend',
    categoryLabel: 'Routing',
    versionOrDetail: 'v6.28',
    description:
      'Manages client-side navigation between Dashboard, Library, Read Mode, Listening Mode, AI Tutor, Vocabulary, Progress, Settings, and About.',
    usedIn: 'frontend/src/App.tsx',
    docsUrl: 'https://reactrouter.com/',
    icon: 'router',
    accentBg: 'bg-rose-50 border-rose-100',
    status: 'Implemented',
  },
  {
    id: 'react-markdown',
    name: 'React Markdown + GFM',
    category: 'frontend',
    categoryLabel: 'Rich Content',
    versionOrDetail: 'react-markdown + remark-gfm + rehype-sanitize',
    description:
      'Safely renders AI Tutor headings, lists, comparison tables, blockquotes, and code snippets with HTML sanitization.',
    usedIn: 'frontend/src/components/MarkdownMessage.tsx',
    docsUrl: 'https://github.com/remarkjs/react-markdown',
    icon: 'markdown',
    accentBg: 'bg-slate-100 border-slate-200',
    status: 'Implemented',
  },

  // Backend Development
  {
    id: 'python',
    name: 'Python',
    category: 'backend',
    categoryLabel: 'Backend Language',
    versionOrDetail: '3.13',
    description:
      'Powers the backend API runtime, PDF parsing, vector indexing, and Groq LLM orchestration.',
    usedIn: 'backend/app/',
    docsUrl: 'https://docs.python.org/3/',
    icon: 'python',
    accentBg: 'bg-amber-50 border-amber-100',
    status: 'Implemented',
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    category: 'backend',
    categoryLabel: 'REST & SSE Framework',
    versionOrDetail: '>=0.115',
    description:
      'Handles REST APIs, multipart PDF uploads, original file streaming, and Server-Sent Events (SSE) for real-time AI answers.',
    usedIn: 'backend/app/main.py & routes/*',
    docsUrl: 'https://fastapi.tiangolo.com/',
    icon: 'fastapi',
    accentBg: 'bg-emerald-50 border-emerald-100',
    status: 'Implemented',
  },
  {
    id: 'uvicorn-pydantic',
    name: 'Uvicorn & Pydantic',
    category: 'backend',
    categoryLabel: 'ASGI & Schema Validation',
    versionOrDetail: 'uvicorn + pydantic v2',
    description:
      'Serves the FastAPI ASGI application and validates typed API payloads and .env environment configuration.',
    usedIn: 'backend/app/schemas/dto.py & config.py',
    docsUrl: 'https://docs.pydantic.dev/',
    icon: 'pydantic',
    accentBg: 'bg-fuchsia-50 border-fuchsia-100',
    status: 'Implemented',
  },
  {
    id: 'sqlalchemy',
    name: 'SQLAlchemy',
    category: 'backend',
    categoryLabel: 'Database ORM',
    versionOrDetail: 'v2.0',
    description:
      'Maps Books, Reading Progress, Vocabulary Words, Chat Messages, and Dictionary Cache entries to relational tables.',
    usedIn: 'backend/app/models/entities.py',
    docsUrl: 'https://docs.sqlalchemy.org/',
    icon: 'sqlalchemy',
    accentBg: 'bg-red-50 border-red-100',
    status: 'Implemented',
  },

  // Artificial Intelligence
  {
    id: 'groq',
    name: 'Groq API',
    category: 'ai',
    categoryLabel: 'AI Inference',
    versionOrDetail: 'groq Python SDK',
    description:
      'Provides ultra-fast LLM inference for context-aware AI Dictionary meanings and streaming AI Tutor explanations.',
    usedIn: 'backend/app/services/groq_service.py & translation_service.py',
    docsUrl: 'https://console.groq.com/docs/overview',
    icon: 'groq',
    accentBg: 'bg-orange-50 border-orange-100',
    status: 'Implemented',
  },
  {
    id: 'llm-models',
    name: 'Groq LLM Models',
    category: 'ai',
    categoryLabel: 'Language Models',
    versionOrDetail: 'openai/gpt-oss-20b',
    description:
      'Generates structured English definitions, Marathi & Hindi contextual translations, examples, and formatted study explanations.',
    usedIn: 'backend/.env (GROQ_MODEL)',
    docsUrl: 'https://console.groq.com/docs/models',
    icon: 'llm',
    accentBg: 'bg-indigo-50 border-indigo-100',
    status: 'Implemented',
  },
  {
    id: 'langchain-splitters',
    name: 'LangChain Text Splitters',
    category: 'ai',
    categoryLabel: 'Chunking Pipeline',
    versionOrDetail: 'langchain-text-splitters >=0.3',
    description:
      'Uses RecursiveCharacterTextSplitter to segment extracted PDF pages into overlapping semantic chunks with page metadata.',
    usedIn: 'backend/app/services/text_extraction.py',
    docsUrl: 'https://python.langchain.com/docs/how_to/recursive_text_splitter/',
    icon: 'langchain',
    accentBg: 'bg-emerald-50 border-emerald-100',
    status: 'Implemented',
  },

  // RAG
  {
    id: 'chromadb',
    name: 'ChromaDB',
    category: 'rag',
    categoryLabel: 'Vector Database',
    versionOrDetail: '>=0.5.15 (Cosine HNSW)',
    description:
      'Stores embedded book chunks per uploaded PDF and performs cosine similarity lookup for grounded AI Tutor answers.',
    usedIn: 'backend/app/services/rag_service.py',
    docsUrl: 'https://docs.trychroma.com/',
    icon: 'chromadb',
    accentBg: 'bg-amber-50 border-amber-100',
    status: 'Implemented',
  },
  {
    id: 'sentence-transformers',
    name: 'Sentence Transformers',
    category: 'rag',
    categoryLabel: 'Vector Embeddings',
    versionOrDetail: 'all-MiniLM-L6-v2',
    description:
      'Encodes book passages and user questions into dense normalized vector embeddings (with Chroma ONNX fallback).',
    usedIn: 'backend/app/services/embedding_service.py',
    docsUrl: 'https://www.sbert.net/',
    icon: 'transformers',
    accentBg: 'bg-purple-50 border-purple-100',
    status: 'Implemented',
  },
  {
    id: 'semantic-search',
    name: 'Hybrid Semantic & Keyword RAG',
    category: 'rag',
    categoryLabel: 'Retrieval Engine',
    versionOrDetail: 'Cosine + Whole-Word + Deictic Page Boost',
    description:
      'Filters irrelevant passages, deduplicates chunks, boosts current page for chapter queries, and separates book citations from general knowledge.',
    usedIn: 'backend/app/services/rag_service.py & routes/chatbot.py',
    docsUrl: 'https://docs.trychroma.com/docs/querying-collections/query-and-get',
    icon: 'rag',
    accentBg: 'bg-indigo-50 border-indigo-100',
    status: 'Implemented',
  },

  // PDF Processing
  {
    id: 'pdfjs',
    name: 'Mozilla PDF.js',
    category: 'pdf',
    categoryLabel: 'Client PDF Renderer',
    versionOrDetail: 'pdfjs-dist v4.8',
    description:
      'Renders original uploaded PDF pages onto HTML Canvas with exact typography/layouts plus an aligned interactive TextLayer for word clicks.',
    usedIn: 'frontend/src/components/pdf/*',
    docsUrl: 'https://mozilla.github.io/pdf.js/',
    icon: 'pdfjs',
    accentBg: 'bg-rose-50 border-rose-100',
    status: 'Implemented',
  },
  {
    id: 'pymupdf',
    name: 'PyMuPDF (fitz)',
    category: 'pdf',
    categoryLabel: 'Server PDF Extractor',
    versionOrDetail: '>=1.24.10',
    description:
      'Extracts fast page-by-page text, word counts, and book metadata on upload to power Listening Mode and RAG indexing.',
    usedIn: 'backend/app/services/text_extraction.py',
    docsUrl: 'https://pymupdf.readthedocs.io/',
    icon: 'pymupdf',
    accentBg: 'bg-amber-50 border-amber-100',
    status: 'Implemented',
  },
  {
    id: 'tesseract',
    name: 'Tesseract.js OCR',
    category: 'pdf',
    categoryLabel: 'Client-Side OCR',
    versionOrDetail: 'tesseract.js v7.0',
    description:
      'Detects scanned/image-only PDF pages and runs browser WebAssembly OCR to overlay clickable word boxes without altering scanned images.',
    usedIn: 'frontend/src/lib/ocrService.ts',
    docsUrl: 'https://tesseract.projectnaptha.com/',
    icon: 'tesseract',
    accentBg: 'bg-teal-50 border-teal-100',
    status: 'Implemented',
  },

  // Text-to-Speech
  {
    id: 'web-speech',
    name: 'Web Speech API (SpeechSynthesis)',
    category: 'tts',
    categoryLabel: 'Audio & Pronunciation',
    versionOrDetail: 'Browser Native',
    description:
      'Drives word pronunciation in the AI Dictionary and full-page narration with adjustable speed (0.5x–2.0x) and live word highlighting in Listening Mode.',
    usedIn: 'frontend/src/lib/tts.ts & ListeningModePage.tsx',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API',
    icon: 'webspeech',
    accentBg: 'bg-purple-50 border-purple-100',
    status: 'Implemented',
  },

  // Database and Storage
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'database',
    categoryLabel: 'Active Local Database',
    versionOrDetail: 'readhelp.db',
    description:
      'Currently active relational store saving uploaded book metadata, reading progress, bookmarks, chat history, dictionary cache, and flashcards.',
    usedIn: 'backend/.env (DATABASE_URL)',
    docsUrl: 'https://www.sqlite.org/docs.html',
    icon: 'sqlite',
    accentBg: 'bg-sky-50 border-sky-100',
    status: 'Implemented',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'database',
    categoryLabel: 'Production Database Driver',
    versionOrDetail: 'psycopg2-binary >=2.9',
    description:
      'Supported relational production database configured in backend requirements and .env.example via SQLAlchemy DATABASE_URL.',
    usedIn: 'backend/requirements.txt & .env.example',
    docsUrl: 'https://www.postgresql.org/docs/',
    icon: 'postgres',
    accentBg: 'bg-blue-50 border-blue-100',
    status: 'Production Driver Ready',
  },
  {
    id: 'indexeddb',
    name: 'IndexedDB',
    category: 'database',
    categoryLabel: 'Browser Offline Storage',
    versionOrDetail: 'readhelp_local_db v2',
    description:
      'Stores cached book metadata and raw PDF ArrayBuffers directly inside the browser for offline reading without localStorage limits.',
    usedIn: 'frontend/src/lib/offlineCache.ts',
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API',
    icon: 'indexeddb',
    accentBg: 'bg-indigo-50 border-indigo-100',
    status: 'Implemented',
  },
  {
    id: 'local-files',
    name: 'Local File Storage',
    category: 'database',
    categoryLabel: 'PDF & Vector Persistence',
    versionOrDetail: 'backend/storage/',
    description:
      'Persists original uploaded PDF files for faithful PDF.js rendering/download alongside ChromaDB vector collections.',
    usedIn: 'backend/storage/uploads & storage/chroma',
    docsUrl: 'https://fastapi.tiangolo.com/advanced/custom-response/#fileresponse',
    icon: 'filestorage',
    accentBg: 'bg-slate-100 border-slate-200',
    status: 'Implemented',
  },

  // Development Tools
  {
    id: 'npm',
    name: 'npm',
    category: 'tooling',
    categoryLabel: 'Package Manager',
    versionOrDetail: 'package.json',
    description:
      'Manages frontend packages (React, PDF.js, Tailwind, Tesseract.js, React Markdown) and TypeScript/Vite build scripts.',
    usedIn: 'frontend/package.json',
    docsUrl: 'https://docs.npmjs.com/',
    icon: 'npm',
    accentBg: 'bg-red-50 border-red-100',
    status: 'Implemented',
  },
  {
    id: 'venv',
    name: 'Python Virtual Environment (venv)',
    category: 'tooling',
    categoryLabel: 'Python Environment',
    versionOrDetail: 'backend/venv + requirements.txt',
    description:
      'Isolates FastAPI, PyMuPDF, ChromaDB, Sentence Transformers, LangChain Splitters, and Groq dependencies reproducibly.',
    usedIn: 'backend/requirements.txt & backend/venv/',
    docsUrl: 'https://docs.python.org/3/library/venv.html',
    icon: 'venv',
    accentBg: 'bg-slate-100 border-slate-200',
    status: 'Implemented',
  },
  {
    id: 'typecheck',
    name: 'TypeScript Compiler & Pyright',
    category: 'tooling',
    categoryLabel: 'Static Analysis',
    versionOrDetail: 'tsc -b & pyrightconfig.json',
    description:
      'Verifies strict compile-time types across React components and FastAPI Python services before runtime.',
    usedIn: 'pyrightconfig.json & frontend/tsconfig.json',
    docsUrl: 'https://microsoft.github.io/pyright/',
    icon: 'typecheck',
    accentBg: 'bg-blue-50 border-blue-100',
    status: 'Implemented',
  },
]

export const MAIN_FEATURES = [
  {
    title: 'Interactive PDF Reading',
    description: 'Preserves original fonts, tables, columns, and diagrams with PDF.js Canvas.',
    route: '/read',
  },
  {
    title: 'AI Dictionary',
    description: 'Click any word for context-aware definitions, IPA, synonyms, and difficulty.',
    route: '/read',
  },
  {
    title: 'Native Language Translation',
    description: 'Instant Marathi, Hindi, and simple English meanings tailored to the paragraph.',
    route: '/read',
  },
  {
    title: 'Listening Mode',
    description: 'Adjustable playback speeds (0.5x–2.0x) with synchronized sentence audio.',
    route: '/listen',
  },
  {
    title: 'Word-by-Word Highlighting',
    description: 'Follow spoken words in real time and highlight difficult vocabulary in books.',
    route: '/listen',
  },
  {
    title: 'AI Tutor with RAG',
    description: 'Ask book questions answered via ChromaDB retrieval + Groq Markdown streaming.',
    route: '/tutor',
  },
  {
    title: 'Vocabulary Management',
    description: 'Save flashcards with context and track mastered vs. learning words.',
    route: '/vocabulary',
  },
  {
    title: 'Learning Progress',
    description: 'Monitor reading streaks, listening minutes, pages completed, and weekly charts.',
    route: '/progress',
  },
]

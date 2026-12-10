# ReadHelp.ai

> **"Read English. Understand Every Word. Learn at Your Own Pace."**

An AI-powered English reading and learning companion that preserves the original formatting of uploaded PDF textbooks, lab manuals, and research papers while providing context-aware English, Marathi, and Hindi word explanations, synchronized text-to-speech, vocabulary flashcards, and a strict PDF-grounded RAG AI Tutor.

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![PDF.js](https://img.shields.io/badge/Mozilla-PDF.js_4.8-EC1C24)](https://mozilla.github.io/pdf.js/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_RAG-F59E0B)](https://www.trychroma.com/)
[![Groq](https://img.shields.io/badge/Groq-LLM_Inference-F97316)](https://groq.com/)

**Repository:** [https://github.com/adityapatil400/ReadHelp.ai](https://github.com/adityapatil400/ReadHelp.ai)  
**Demo Video:** [Watch ReadHelp.ai Demo on Google Drive](https://drive.google.com/drive/folders/1x35ME-8mF7PsxUwniJNyrg6pOJxuFh0G?usp=drive_link)

<p align="center">
  <img src="screenshots/read-mode.png" alt="ReadHelp.ai Read Mode with Original PDF Rendering and AI Dictionary Panel" width="95%" />
</p>

---

## Table of Contents

- [About the Project](#about-the-project)
- [Problem Statement](#problem-statement)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [How RAG Works](#how-rag-works)
- [Demo Video & Application Screenshots](#application-screenshots)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Usage Guide](#usage-guide)
- [Project Structure](#project-structure)
- [Future Enhancements](#future-enhancements)
- [Contribution Guidelines](#contribution-guidelines)
- [License and Acknowledgements](#license-and-acknowledgements)

---

## About the Project

**ReadHelp.ai** is a single-user, local-first web application built to help students and English learners read dense English PDFs without breaking flow. Instead of reformatting PDFs into plain HTML or forcing readers to switch between external translators, search engines, and chatbots, ReadHelp.ai renders the authentic original PDF pages using Mozilla PDF.js and layers interactive word lookup, bilingual explanations, audio narration, and book-grounded question answering directly inside the reading workspace.

### Who Is It For?
- **Engineering and college students** reading technical textbooks, lecture slides, lab manuals, and research papers.
- **English language learners** whose native language is Marathi or Hindi and who want simple English explanations alongside native translations.
- **Self-paced readers** who want vocabulary flashcards, reading streaks, and distraction-free Light, Sepia, and Dark night-reading themes.

### What Makes ReadHelp.ai Different from Traditional PDF Readers?
- **Preserves original layout:** Renders real PDF pages via HTML Canvas while placing an aligned transparent text layer on top—keeping tables, diagrams, multi-column layouts, and code blocks intact.
- **Context-aware explanations:** Dictionary lookups send the enclosing sentence, surrounding paragraph, and page number to Groq so proper nouns, technical terms, and abbreviations (for example, `"Amazon"` in `"Amazon Web Services"`) are explained accurately in context.
- **Strict PDF-grounded AI Tutor:** A two-level validation gate prevents the chatbot from answering out-of-scope questions with unverified pretrained knowledge.

---

## Problem Statement

Reading academic and technical English PDFs poses recurring friction for non-native learners:
- **Disrupted reading flow:** Copying unfamiliar terms into browser tabs or external translation apps breaks concentration every few sentences.
- **Contextless dictionary definitions:** Standard dictionaries give generic definitions that fail on domain-specific engineering terms, brands, and idioms.
- **Lack of native-language support:** Technical concepts are often easier to grasp when simple English is paired with accurate Marathi or Hindi meanings.
- **Pronunciation and listening barriers:** Readers struggle with unfamiliar pronunciation when reading silently without audio support.
- **LLM hallucinations:** Generic AI chatbots frequently invent details or answer from general knowledge even when a textbook does not cover a topic.

---

## Key Features

### 1. Interactive PDF Reading
- **Original PDF Rendering:** Renders uploaded PDFs page-by-page onto HiDPI HTML `<canvas>` surfaces via `pdfjs-dist` with an aligned interactive `.textLayer`, preserving original fonts, diagrams, tables, columns, and margins.
- **Lazy Rendering & Caching:** Uses `IntersectionObserver` to render visible pages first and release distant offscreen canvases on large documents, with `IndexedDB` caching for local binary access.
- **3-Zone Reader Toolbar:** Organized into **Navigation** (book switcher, editable page jump), **View** (zoom, Fit Width / Fit Page, Light / Sepia / Dark inverted-page themes, distraction-free Focus Mode), and **Actions** (in-PDF text search, inline Listen toggle, Bookmark, and overflow menu for PDF download and settings).
- **3-Tier Word Highlighting:** Distinguishes CEFR-threshold difficult words (`B1+`, `B2+`, `C1`, dotted underline), saved flashcards (solid underline), and recently looked-up terms (soft background tint), or underlines on hover only.
- **Scanned Page OCR:** Automatically detects pages without extractable text and offers optional client-side **Tesseract.js** WebAssembly OCR, overlaying clickable word boxes over the untouched scanned image.

### 2. AI Dictionary
- **Click or Hover Word Lookup:** Uses browser caret hit-testing and split-span bridging on the PDF text layer to identify clicked or hovered words along with their enclosing sentence and same-column paragraph.
- **Rich Bilingual Card:** Displays the word, part of speech, difficulty level (`Beginner` / `Intermediate` / `Advanced`), IPA phonetics, audio pronunciation button, English meaning, simple explanation, **Marathi** and **Hindi** meanings rendered in `Noto Sans Devanagari`, an example sentence from the active page, and synonyms.
- **Selection Quick Actions:** Dragging across multi-word passages or code snippets opens an anchored action pill (`Explain selection`, `Translate`, `Summarize`).
- **One-Click Flashcard Saving:** Save any looked-up word directly to My Vocabulary and track words saved in the current reading session.

### 3. Listening Mode
- **Inline Read Mode Audio Bar:** Toggling **Listen** opens a synchronized audio player directly inside Read Mode (legacy `/listen` route redirects to `/read?listen=1`).
- **Web Speech API Playback:** Uses browser `SpeechSynthesis` with selectable English voices, adjustable playback speeds (`0.75x`, `1.0x`, `1.25x`, `1.5x`), Play / Pause / Resume / Stop, previous/next sentence navigation, repeat toggle, and live word-by-word caption highlighting.

### 4. AI Tutor — Groq + Strict PDF-Grounded RAG
- **Grounded Book Q&A:** Answers questions strictly from the active book's retrieved PDF excerpts using SSE streaming and GitHub-Flavored Markdown (headings, lists, code blocks, comparison tables).
- **Two-Level Validation Gate:** Verifies topic relevance and answer support before streaming so unsupported or out-of-scope questions (for example, asking about Microsoft Azure when reading an AWS PDF) politely report `"Not found in your book"` instead of hallucinating.
- **Partial Information Handling:** When a topic exists in the book but specific sub-details are absent, explains only what the PDF covers and explicitly states which details are missing.
- **Book Isolation & Source Citations:** Scopes vector queries, conversation history, and `Source: Page X` badges strictly to the selected `book_id`.
- **Responsive Mobile Drawer:** Adapts into a slide-up bottom sheet on smaller viewports while offering empty-state quick actions (`Summarize this page`, `Explain the code on this page`, `Quiz me`) and quick-reply chips.

### 5. Vocabulary Management
- Save difficult words directly from the AI Dictionary popup or right-hand panel with book and page context.
- Browse saved words in **My Vocabulary**, filter by learning status or language, hear pronunciations, and mark cards as mastered.

### 6. Learning Dashboard & Analytics
- Tracks total reading time, listening time, words learned, books completed, reading progress per book, and daily streaks (`readhelp.db` + header streak/daily-goal chip).
- Displays weekly reading/listening charts and recent reading activity on **Dashboard** and **Progress**.

---

## Technology Stack

Every technology listed below is verified directly against `frontend/package.json`, `backend/requirements.txt`, and the source tree.

| Category | Technology | Version / Library | Role in ReadHelp.ai |
|---|---|---|---|
| **Frontend** | React | `18.3.1` | Builds the interactive SPA UI, split-pane reader, and bottom-sheet components |
| | TypeScript | `5.6.3` | Enforces static typing across book state, PDF viewer APIs, and REST/SSE clients |
| | Vite + PWA | `vite 6.0`, `vite-plugin-pwa 2.0` | Dev server with `/api` proxy, production bundling, and Workbox app-shell caching |
| | Tailwind CSS | `3.4.15` | Utility styling, Light/Sepia/Dark surfaces, typography (`Inter`, `Noto Sans Devanagari`, `Newsreader`) |
| | React Router | `react-router-dom 6.28` | Client-side routes (`/`, `/library`, `/read`, `/vocabulary`, `/progress`, `/settings`) |
| | UI Primitives | `class-variance-authority`, `clsx`, `tailwind-merge` | Custom shadcn/ui-pattern `Button`, `Card`, `Badge`, `Input`, and `Modal` components |
| | Icons & Markdown | `lucide-react`, `react-markdown`, `remark-gfm`, `rehype-sanitize` | Vector UI icons and sanitized GFM Markdown + table rendering for AI Tutor answers |
| **Backend** | Python & FastAPI | Python `3.11+`, `fastapi >=0.115.0` | REST endpoints, multipart PDF upload, original PDF file streaming, and SSE chat streaming |
| | Uvicorn & Pydantic | `uvicorn >=0.32.0`, `pydantic >=2.9.0`, `pydantic-settings` | ASGI server, typed DTO validation (`app/schemas/dto.py`), and `.env` loading |
| | SQLAlchemy | `sqlalchemy >=2.0.35` | ORM models for books, bookmarks, reading analytics, dictionary cache, flashcards, and chat logs |
| **AI & LLM** | Groq API | `groq >=0.11.0` (`openai/gpt-oss-20b` + fallbacks) | Low-latency LLM inference for AI Dictionary meanings, Level-2 validation, and AI Tutor streaming |
| | LangChain Splitters | `langchain-text-splitters >=0.3.0` | `RecursiveCharacterTextSplitter` splits PDF pages into overlapping chunks with page numbers |
| **RAG & Vector Search** | ChromaDB | `chromadb >=0.5.15` | Persistent local cosine-HNSW vector store (`storage/chroma/`) partitioned per `book_id` |
| | Sentence Transformers | `sentence-transformers >=3.2.0` (`all-MiniLM-L6-v2`) | Generates normalized dense embeddings for semantic retrieval (with Chroma default ONNX fallback) |
| **PDF Processing** | Mozilla PDF.js | `pdfjs-dist 4.8.69` | Renders original PDF pages to Canvas and overlays aligned `.textLayer` spans |
| | PyMuPDF (`fitz`) | `pymupdf >=1.24.10` | Extracts page text, word counts, and metadata server-side on PDF upload |
| | Tesseract.js | `tesseract.js 7.0.0` | Optional client-side WebAssembly OCR for scanned/image-only PDF pages |
| **Text-to-Speech** | Web Speech API | Browser `SpeechSynthesis` | Word pronunciation and synchronized sentence/word playback in the Listen bar |
| **Database & Storage** | SQLite (Active Local) | `readhelp.db` | Local relational database enabled by default in `DATABASE_URL` |
| | PostgreSQL (Driver Ready) | `psycopg2-binary >=2.9.9` | Configured in `requirements.txt` and `backend/.env.example` for production PostgreSQL |
| | IndexedDB & Filesystem | Browser IndexedDB, `backend/storage/uploads/` | Caches uploaded PDF binaries offline in the browser and stores original PDFs on disk |
| **Development Tools** | npm, Python `venv`, `tsc`, Pyright | `package.json`, `requirements.txt`, `pyrightconfig.json` | Dependency isolation, static type checks, and production build checks |

---

## System Architecture

```mermaid
flowchart TD
    U[User / Student] --> FE["React + TypeScript + Vite Frontend\n(PDF.js Canvas + TextLayer, Tesseract.js OCR, Web Speech TTS, IndexedDB)"]

    FE -->|"REST JSON / Multipart Upload / SSE (/api/*)"| API["FastAPI + Pydantic + SQLAlchemy Backend"]

    API --> PDF["PDF & Storage Layer\nPyMuPDF Extraction + Original PDF File Streaming\n(backend/storage/uploads/)"]
    API --> DICT["AI Dictionary Service\nGroq LLM + Sentence/Paragraph Context + SQLite Cache"]
    API --> RAG["Strict RAG Pipeline\nLangChain RecursiveCharacterTextSplitter\n+ Sentence Transformers (all-MiniLM-L6-v2)"]

    RAG --> VDB[("ChromaDB Vector Store\nBook-Isolated Collections (HNSW Cosine)")]
    VDB --> VAL["Two-Level Validation\nL1: Similarity + Initialism Gate\nL2: Groq Answer-Support Verifier"]
    VAL -->|"Supported / Partial"| GEN["Groq Streaming LLM\nStrict PDF-Only System Prompt"]
    VAL -->|"Unsupported"| REF["Polite Out-of-Scope Refusal\n(No Hallucinated LLM Output)"]

    API --> DB[("SQLite (readhelp.db)\nPostgreSQL-Ready via DATABASE_URL")]

    PDF --> RES["Response to User\nOriginal PDF Layout, Word Highlights, Marathi/Hindi Meaning,\nSynchronized Audio & Cited Markdown Tutor Answer"]
    DICT --> RES
    GEN --> RES
    REF --> RES
```

---

## How RAG Works

ReadHelp.ai's Retrieval-Augmented Generation pipeline is designed for **source fidelity and hallucination prevention**:

1. **PDF Upload (`POST /api/books/upload`)** *(Implemented)* — Validates PDF headers and size (`<= 50 MB`) and saves the original file to `backend/storage/uploads/`.
2. **Text Extraction with Page Metadata** *(Implemented)* — PyMuPDF extracts page-by-page text (`pageNumber`, `wordCount`) and book metadata while preserving original page numbers.
3. **Overlapping Semantic Chunking** *(Implemented)* — `langchain_text_splitters.RecursiveCharacterTextSplitter` (`chunk_size=1000`, `chunk_overlap=180`) splits non-empty pages into chunks tagged with `chunk_id` and `page_number`.
4. **Embedding Generation** *(Implemented)* — `embedding_service.py` encodes chunks with `sentence-transformers` (`all-MiniLM-L6-v2`), falling back gracefully to Chroma's built-in embedding function if needed.
5. **Book-Specific Vector Storage** *(Implemented)* — Chunks and embeddings are stored in a book-specific ChromaDB cosine-HNSW collection (`book_{book_id}`) with `{"book_id": book_id, "page_number": ...}` metadata.
6. **User Question & Deictic Context** *(Implemented)* — Queries sent to `POST /api/chatbot/stream` include `book_id`, `message`, `current_page`, and optional `selected_text`. Deictic prompts (`"this page"`, `"summarize"`, `"quiz me"`) target the active page directly.
7. **Book-Isolated Hybrid Retrieval (Level 1)** *(Implemented)* — Queries only the selected `book_id` collection using cosine similarity, whole-word/stem matching, capitalized multi-word initialisms (e.g., `"ELB"` matching `"Elastic Load Balancing"`), calibrated thresholds (`sim >= 0.32` for semantic paraphrases; `sim >= 0.22` with keyword overlap), and chunk deduplication.
8. **Relevance & Answer Support Validation (Level 2)** *(Implemented)* — Before generating prose, `validate_answer_support()` verifies whether the retrieved chunks actually support the question (`supported`, `partial`, or `unsupported`) and identifies exact `supported_pages` without introducing external terms.
9. **Strict Groq Streaming Generation** *(Implemented)* — If unsupported (or Level 1 finds no relevant chunks), the server immediately returns the refusal notice without calling the LLM to fabricate an answer. Otherwise, Groq streams a Markdown response constrained strictly to the verified `[Page X]` excerpts.
10. **Source Verification & UI Badges** *(Implemented)* — Citations are deduplicated and restricted to verified supporting pages, rendered below answers as `Source: Page X` alongside **Answer from your book**, **Partially available in your book**, or **Not found in your book**.

*Optional future enhancement (not yet implemented):* Automated background server-side OCR indexing into ChromaDB for large multi-hundred-page image-only PDFs (currently OCR runs on demand per page in the browser via Tesseract.js).

---

## Application Screenshots

### Dashboard
Direct-entry local-first workspace with reading statistics, daily streak chip, and quick resume cards.

<p align="center">
  <img src="screenshots/dashboard.png" alt="ReadHelp.ai Dashboard" width="95%" />
</p>

### Original PDF Reading Mode
Mozilla PDF.js Canvas rendering with calm 3-zone toolbar, CEFR-calibrated word highlights, and AI Panel empty state.

<p align="center">
  <img src="screenshots/read-mode.png" alt="ReadHelp.ai PDF Read Mode" width="95%" />
</p>

### Context-Aware AI Dictionary
Word click highlighting (`microservices`), floating quick card, and full Marathi/Hindi/English explanation panel.

<p align="center">
  <img src="screenshots/ai-dictionary.png" alt="ReadHelp.ai AI Dictionary" width="95%" />
</p>

### Inline Listening Mode
Synchronized sentence/word narration (`0.75x–1.5x`) embedded directly inside Read Mode.

<p align="center">
  <img src="screenshots/listening-mode.png" alt="ReadHelp.ai Inline Listening Mode" width="95%" />
</p>

### AI Tutor (Strict PDF-Grounded RAG)
Clean Markdown tables for book-supported questions and explicit `"Not found in your book"` handling for unsupported topics.

<p align="center">
  <img src="screenshots/ai-tutor.png" alt="ReadHelp.ai AI Tutor" width="95%" />
</p>

### Technology Stack (Settings -> About & Tech Stack)
Interactive stack explorer and system architecture view inside Settings.

<p align="center">
  <img src="screenshots/tech-stack.png" alt="ReadHelp.ai Technology Stack" width="95%" />
</p>

### Demo Video
Watch the walkthrough of ReadHelp.ai (PDF reading, AI Dictionary, Inline Listening Mode, and Strict PDF-Grounded RAG AI Tutor):

- **Google Drive Demo:** [https://drive.google.com/drive/folders/1x35ME-8mF7PsxUwniJNyrg6pOJxuFh0G?usp=drive_link](https://drive.google.com/drive/folders/1x35ME-8mF7PsxUwniJNyrg6pOJxuFh0G?usp=drive_link)

---

## Installation and Setup

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** and **npm**
- A **Groq API Key** from [Groq Console](https://console.groq.com/) (required for live AI Dictionary & AI Tutor responses; offline/demo fallbacks activate automatically if omitted)

### 1. Clone the Repository

```bash
git clone https://github.com/adityapatil400/ReadHelp.ai.git
cd ReadHelp.ai
```

### 2. Backend Setup (FastAPI)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and add your `GROQ_API_KEY` (see [Environment Variables](#environment-variables)). Then start the backend server:

```bash
uvicorn app.main:app --reload --port 8000
```

Verify the backend health endpoint at `http://127.0.0.1:8000/api/health`.

### 3. Frontend Setup (React + Vite)

Open a new terminal in the project root:

```bash
cd frontend
npm install
cp .env.example .env            # Defaults VITE_API_BASE_URL=/api
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api` requests to `http://127.0.0.1:8000`.

### 4. Optional Verification Tests

Run the automated backend end-to-end suite (uses an isolated temporary database and Chroma directory):

```bash
python3 backend/tests/test_api_e2e.py
```

Build the frontend TypeScript + Vite production bundle:

```bash
cd frontend && npm run build
```

---

## Environment Variables

### Backend (`backend/.env.example`)

Copy `backend/.env.example` to `backend/.env` and replace placeholder values locally. **Never commit `.env` files or real credentials.**

```env
# Application
APP_NAME=ReadHelp.ai
APP_ENV=development
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# Database (PostgreSQL in production, SQLite fallback for local quickstart)
DATABASE_URL=sqlite:///./readhelp.db
# DATABASE_URL=postgresql+psycopg2://postgres:postgres@localhost:5432/readhelp

# File Storage & Vector DB
UPLOAD_DIR=./storage/uploads
CHROMA_DIR=./storage/chroma
MAX_UPLOAD_SIZE_MB=50

# AI & Embeddings
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
EMBEDDING_MODEL=all-MiniLM-L6-v2
```

### Frontend (`frontend/.env.example`)

```env
VITE_API_BASE_URL=/api
```

| Variable | Scope | Description |
|---|---|---|
| `GROQ_API_KEY` | Backend only | API key for Groq LLM dictionary & RAG tutor calls (never exposed to browser JS) |
| `GROQ_MODEL` | Backend only | Default Groq chat model (`openai/gpt-oss-20b`, with automatic fallback candidates) |
| `EMBEDDING_MODEL` | Backend only | Sentence Transformers embedding model (`all-MiniLM-L6-v2`) |
| `DATABASE_URL` | Backend only | SQLite local path or PostgreSQL connection string (`postgresql+psycopg2://...`) |
| `UPLOAD_DIR` / `CHROMA_DIR` | Backend only | Directories for uploaded PDF files and ChromaDB vector collections |
| `MAX_UPLOAD_SIZE_MB` | Backend only | Maximum allowed PDF upload size in megabytes (`50`) |
| `CORS_ORIGINS` | Backend only | Comma-separated allowed frontend origins |
| `VITE_API_BASE_URL` | Frontend | Base API prefix routed through Vite proxy (`/api`) |

---

## Usage Guide

1. **Open ReadHelp.ai:** Visit `http://localhost:5173` — the Dashboard opens immediately without requiring login or sign-up.
2. **Upload an English PDF:** Click **Upload PDF** in the top-left sidebar (or press `Cmd+O` / `Ctrl+O`) and select any PDF up to 50 MB (or try the built-in sample book).
3. **Start Reading in Original Layout:** Open the book in **Read** mode to view original PDF pages with Fit Width / Fit Page, Light / Sepia / Dark night-inversion themes, Focus mode, and in-PDF search (`Cmd+F` / `Ctrl+F`).
4. **Look Up Unfamiliar Words:** Click (or enable hover lookup for) any word on a page to highlight it and extract its enclosing sentence and paragraph.
5. **Read Native Meanings:** View the English meaning, simple explanation, IPA pronunciation, and Marathi or Hindi translation inside the AI Dictionary panel (choose your preferred language inside the panel).
6. **Listen to Pages:** Click **Listen** in the reader toolbar to open the inline audio bar with speed controls (`0.75x–1.5x`) and sentence-by-sentence Web Speech playback.
7. **Ask the AI Tutor:** Switch to the **AI Tutor** tab (or select a passage/code snippet on the PDF and click **Explain selection**) to ask grounded questions with `Source: Page X` citations.
8. **Save Flashcards:** Click **Save flashcard** on any looked-up word and review or mark mastered words under **My Vocabulary**.
9. **Track Learning Progress:** Check your daily streak, reading minutes, books completed, and vocabulary growth in **Progress** and the header streak/goal chip.

---

## Project Structure

```text
ReadHelp.ai/
├── README.md
├── .gitignore
├── pyrightconfig.json
├── screenshots/                        # Application UI screenshots for documentation
│   ├── dashboard.png
│   ├── read-mode.png
│   ├── ai-dictionary.png
│   ├── listening-mode.png
│   ├── ai-tutor.png
│   └── tech-stack.png
├── backend/
│   ├── .env.example                    # Backend environment template (no secrets)
│   ├── requirements.txt                # Python dependencies
│   ├── app/
│   │   ├── main.py                     # FastAPI entrypoint, CORS, /api/health, router wiring
│   │   ├── config.py                   # Pydantic Settings & backend/.env loading
│   │   ├── database/session.py         # SQLAlchemy engine & session dependency
│   │   ├── models/entities.py          # Book, VocabularyWord, ChatMessage, DictionaryCache tables
│   │   ├── schemas/dto.py              # Pydantic request/response contracts
│   │   ├── routes/
│   │   │   ├── books.py                # Upload, list, rename, delete, original /file streaming
│   │   │   ├── reader.py               # Reading progress, bookmarks, reading/listening timers
│   │   │   ├── dictionary.py           # Contextual AI dictionary (/explain, /lookup)
│   │   │   ├── chatbot.py              # Strict PDF-grounded RAG SSE streaming & history
│   │   │   ├── vocabulary.py           # Flashcard CRUD & mastery tracking
│   │   │   └── analytics.py            # Aggregated reading, listening & vocabulary stats
│   │   └── services/
│   │       ├── pdf_service.py          # PDF header/size validation & disk storage
│   │       ├── text_extraction.py      # PyMuPDF page extraction & LangChain chunking
│   │       ├── embedding_service.py    # Sentence Transformers vector encoding
│   │       ├── rag_service.py          # ChromaDB book-isolated indexing & calibrated retrieval
│   │       ├── groq_service.py         # Level-2 support validator & strict Groq SSE streamer
│   │       └── translation_service.py  # Contextual dictionary prompt, JSON validation & caching
│   └── tests/
│       └── test_api_e2e.py             # Isolated backend E2E verification suite
└── frontend/
    ├── .env.example                    # Frontend environment template
    ├── index.html                      # Inter, Noto Sans Devanagari & Newsreader font imports
    ├── package.json                    # React, PDF.js, Tesseract.js, Tailwind & Vite dependencies
    ├── tailwind.config.js
    ├── tsconfig.json
    ├── vite.config.ts                  # Vite + /api proxy + VitePWA configuration
    ├── public/icons/                   # PWA app icons
    └── src/
        ├── App.tsx                     # Root routes & legacy redirects
        ├── index.css                   # PDF.js textLayer styles, dark canvas inversion & focus rings
        ├── context/AppContext.tsx      # App state, settings, offline sync & recent lookups
        ├── services/api.ts             # Typed REST & SSE client
        ├── types/index.ts              # Shared TypeScript interfaces
        ├── data/techStack.ts           # Verified stack metadata for Settings -> About
        ├── lib/
        │   ├── dictionary.ts           # CEFR difficulty heuristics & token cleaning
        │   ├── ocrService.ts           # Client-side Tesseract.js WebAssembly OCR helper
        │   ├── offlineCache.ts         # IndexedDB storage for books & PDF binaries
        │   ├── pdfLocal.ts             # Client PDF metadata & fallback text extractor
        │   ├── pdfWordInteraction.ts   # Caret hit-testing, column paragraphs & highlights
        │   ├── pdfWorker.ts            # Shared PDF.js worker registration
        │   ├── sampleData.ts           # Built-in sample book content
        │   ├── samplePdfGenerator.ts   # Generates sample multi-page PDF bytes in memory
        │   └── tts.ts                  # Web Speech API wrapper & word timing tokenizer
        ├── components/
        │   ├── AiTutorPanel.tsx        # RAG chat UI, grounding badges, citations & quick chips
        │   ├── DictionaryPanel.tsx     # Empty state, bilingual word card & selection actions
        │   ├── MarkdownMessage.tsx     # Sanitized GFM Markdown & table renderer
        │   ├── PdfUploadModal.tsx      # Drag-and-drop PDF upload modal
        │   ├── layout/AppShell.tsx     # Simplified 6-item sidebar, streak chip & Cmd+K search
        │   └── pdf/
        │       ├── PdfDocumentViewer.tsx # Lazy PDF.js document loader, zoom, search & download
        │       ├── PdfPageView.tsx     # Canvas + PDF.js/OCR TextLayer + 3-tier highlights
        │       └── InlineListenBar.tsx # Embedded Web Speech audio bar in Read Mode
        └── pages/
            ├── DashboardPage.tsx
            ├── LibraryPage.tsx
            ├── ReadModePage.tsx        # Redesigned 3-zone Read Mode + mobile bottom sheet
            ├── VocabularyPage.tsx
            ├── LearningProgressPage.tsx
            ├── SettingsPage.tsx        # Preferences + About & Tech Stack tab
            └── AboutTechStackPage.tsx  # Architecture diagram & verified stack cards
```

---

## Future Enhancements

The following capabilities are planned improvements and are **not yet implemented**:
- Support for additional Indian regional languages beyond Marathi and Hindi (for example, Tamil, Telugu, Gujarati, and Bengali).
- Pronunciation practice with microphone speech-to-text accuracy feedback.
- Server-side batch OCR and layout detection for multi-column scanned PDFs before RAG indexing.
- Interactive spaced-repetition vocabulary quizzes generated from saved flashcards.
- Personalized reading recommendations and adaptive CEFR difficulty progression.
- Full offline AI inference / locally cached RAG embeddings without requiring an active backend connection.

---

## Contribution Guidelines

Contributions, bug reports, and documentation improvements are welcome:

1. **Fork the repository** on GitHub.
2. **Create a feature branch:**
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. **Make your changes** and verify locally:
   - Frontend: `cd frontend && npm run build`
   - Backend: `python3 backend/tests/test_api_e2e.py`
4. **Commit clearly** (never commit `.env`, API keys, `node_modules/`, `venv/`, or `storage/`).
5. **Push to your fork and open a Pull Request** describing what changed and how it was tested.
6. For bugs or feature requests, open a GitHub Issue with reproduction steps and environment details.

---

## License and Acknowledgements

- **License:** No `LICENSE` file is currently included in this repository. Please contact the repository maintainer ([adityapatil400](https://github.com/adityapatil400)) regarding licensing and reuse permissions.
- **Acknowledgements:** Built with [React](https://react.dev/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [Lucide Icons](https://lucide.dev/), [Mozilla PDF.js](https://mozilla.github.io/pdf.js/), [Tesseract.js](https://tesseract.projectnaptha.com/), [FastAPI](https://fastapi.tiangolo.com/), [SQLAlchemy](https://www.sqlalchemy.org/), [PyMuPDF](https://pymupdf.readthedocs.io/), [LangChain Text Splitters](https://python.langchain.com/), [Sentence Transformers](https://www.sbert.net/), [ChromaDB](https://www.trychroma.com/), and [Groq](https://groq.com/).

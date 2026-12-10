# ReadHelp.ai — AI-Powered English Reading Companion

> **"Read English. Understand Every Word. Learn at Your Own Pace."**

ReadHelp.ai combines an interactive English PDF book reader, word-by-word native-language dictionary (Marathi, Hindi, English), synchronized Web Speech audiobook player, vocabulary flashcard deck, learning analytics, and a Groq + ChromaDB RAG AI tutor.

## Architecture

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Router, `pdfjs-dist` (local PDF preview & fallback extraction), Web Speech API TTS (`src/lib/tts.ts`).
- **Backend (`backend/`)**: FastAPI, SQLAlchemy (PostgreSQL-ready with SQLite local default), PyMuPDF (`fitz`), LangChain text splitters, Sentence Transformers (`all-MiniLM-L6-v2`), ChromaDB, and Groq API streaming SSE.

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add your GROQ_API_KEY in .env (optional; clearly labeled Demo Mode runs if omitted)
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

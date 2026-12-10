import {
  AnalyticsSummary,
  BackendStatus,
  Book,
  ChatMessage,
  DictionaryEntry,
  NativeLanguage,
  VocabularyWord,
} from '@/types'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  if (!res.ok) {
    let detail = `Request failed (${res.status})`
    try {
      const data = await res.json()
      if (data?.detail) detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail)
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail)
  }

  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  async getHealth(): Promise<BackendStatus> {
    try {
      const data = await request<{
        status: string
        groq_configured: boolean
        rag_ready: boolean
        database_mode: string
      }>('/health')
      const modeLabel: BackendStatus['modeLabel'] = data.groq_configured
        ? 'Live AI (Groq + RAG)'
        : 'Backend Connected (Demo AI)'
      return {
        online: true,
        groqConfigured: data.groq_configured,
        ragReady: data.rag_ready,
        databaseMode: data.database_mode,
        modeLabel,
      }
    } catch {
      return {
        online: false,
        groqConfigured: false,
        ragReady: false,
        databaseMode: 'localStorage',
        modeLabel: 'Offline Demo Mode',
      }
    }
  },

  async listBooks(): Promise<Book[]> {
    return request<Book[]>('/books')
  },

  uploadBook(
    file: File,
    meta: { title?: string; author?: string; coverThumbnail?: string },
    onProgress?: (pct: number) => void
  ): Promise<Book> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', `${API_BASE}/books/upload`)
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.min(90, Math.round((e.loaded / e.total) * 90)))
        }
      }
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100)
          try {
            resolve(JSON.parse(xhr.responseText))
          } catch {
            reject(new Error('Invalid server response during book upload'))
          }
        } else {
          let message = `Upload failed (${xhr.status})`
          try {
            const parsed = JSON.parse(xhr.responseText)
            if (parsed?.detail) message = parsed.detail
          } catch {
            // ignore
          }
          reject(new Error(message))
        }
      }
      xhr.onerror = () => reject(new Error('Network error while uploading PDF'))

      const form = new FormData()
      form.append('file', file)
      if (meta.title) form.append('title', meta.title)
      if (meta.author) form.append('author', meta.author)
      if (meta.coverThumbnail) form.append('cover_thumbnail', meta.coverThumbnail)
      xhr.send(form)
    })
  },

  async renameBook(bookId: string, title: string, author?: string): Promise<Book> {
    return request<Book>(`/books/${bookId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title, author }),
    })
  },

  async deleteBook(bookId: string): Promise<void> {
    return request<void>(`/books/${bookId}`, { method: 'DELETE' })
  },

  getBookFileUrl(bookId: string, download = false): string {
    return `${API_BASE}/books/${bookId}/file${download ? '?download=true' : ''}`
  },

  async fetchBookPdfBytes(bookId: string): Promise<ArrayBuffer> {
    const res = await fetch(`${API_BASE}/books/${bookId}/file`)
    if (!res.ok) {
      throw new Error(`Unable to load original PDF (${res.status})`)
    }
    return res.arrayBuffer()
  },

  async saveReadingProgress(
    bookId: string,
    payload: {
      currentPage: number
      bookmarks?: number[]
      readingSecondsDelta?: number
      listeningSecondsDelta?: number
    }
  ): Promise<Book> {
    return request<Book>(`/reader/${bookId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({
        current_page: payload.currentPage,
        bookmarks: payload.bookmarks,
        reading_seconds_delta: payload.readingSecondsDelta ?? 0,
        listening_seconds_delta: payload.listeningSecondsDelta ?? 0,
      }),
    })
  },

  async explainWord(params: {
    word: string
    nativeLanguage: NativeLanguage
    sentence?: string
    paragraph?: string
    pageNumber?: number
    bookId?: string
  }): Promise<DictionaryEntry> {
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 18000)

    try {
      const data = await request<{
        word: string
        pronunciation: string
        part_of_speech: string
        english_meaning: string
        simple_explanation: string
        marathi_meaning: string
        hindi_meaning: string
        native_meaning: string
        target_language: NativeLanguage
        example_sentence: string
        synonyms: string[]
        antonyms: string[]
        difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
        contextual_meaning: string
        is_proper_noun_or_technical?: boolean
        cached?: boolean
      }>('/dictionary/explain', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          word: params.word,
          sentence: params.sentence,
          paragraph: params.paragraph,
          page_number: params.pageNumber,
          target_language: params.nativeLanguage,
          book_id: params.bookId,
        }),
      })

      return {
        word: data.word,
        phonetic: data.pronunciation,
        partOfSpeech: data.part_of_speech,
        englishMeaning: data.english_meaning,
        simpleExplanation: data.simple_explanation,
        marathiMeaning: data.marathi_meaning,
        hindiMeaning: data.hindi_meaning,
        nativeLanguage: data.target_language,
        nativeTranslation: data.native_meaning,
        exampleSentence: data.example_sentence,
        synonyms: data.synonyms || [],
        antonyms: data.antonyms || [],
        difficultyLevel: data.difficulty,
        contextualMeaning: data.contextual_meaning,
        isProperNounOrTechnical: Boolean(data.is_proper_noun_or_technical),
        cached: Boolean(data.cached),
        source: 'groq',
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('Dictionary request timed out after 18s. Please retry.')
      }
      if (err instanceof TypeError) {
        throw new Error(
          'Cannot reach the FastAPI backend at /api/dictionary/explain. Ensure uvicorn is running on port 8000.'
        )
      }
      throw err
    } finally {
      window.clearTimeout(timeoutId)
    }
  },

  async listVocabulary(): Promise<VocabularyWord[]> {
    return request<VocabularyWord[]>('/vocabulary')
  },

  async saveVocabularyWord(word: Omit<VocabularyWord, 'id' | 'createdAt' | 'mastered'>): Promise<VocabularyWord> {
    return request<VocabularyWord>('/vocabulary', {
      method: 'POST',
      body: JSON.stringify({
        word: word.word,
        phonetic: word.phonetic,
        part_of_speech: word.partOfSpeech,
        english_meaning: word.englishMeaning,
        native_language: word.nativeLanguage,
        native_translation: word.nativeTranslation,
        example_sentence: word.exampleSentence,
        synonyms: word.synonyms,
        book_id: word.bookId,
        book_title: word.bookTitle,
        page_number: word.pageNumber,
      }),
    })
  },

  async toggleVocabularyMastered(wordId: string, mastered: boolean): Promise<VocabularyWord> {
    return request<VocabularyWord>(`/vocabulary/${wordId}`, {
      method: 'PATCH',
      body: JSON.stringify({ mastered }),
    })
  },

  async deleteVocabularyWord(wordId: string): Promise<void> {
    return request<void>(`/vocabulary/${wordId}`, { method: 'DELETE' })
  },

  async getChatHistory(bookId: string): Promise<ChatMessage[]> {
    return request<ChatMessage[]>(`/chatbot/history/${bookId}`)
  },

  async clearChatHistory(bookId: string): Promise<void> {
    return request<void>(`/chatbot/history/${bookId}`, { method: 'DELETE' })
  },

  async streamChat(
    payload: {
      bookId: string
      message: string
      nativeLanguage: NativeLanguage
      currentPage?: number
      selectedText?: string
    },
    handlers: {
      onToken: (token: string) => void
      onMeta?: (meta: { citations?: ChatMessage['citations']; grounding?: ChatMessage['grounding'] }) => void
      onDone?: () => void
    }
  ): Promise<void> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    const res = await fetch(`${API_BASE}/chatbot/stream`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        book_id: payload.bookId,
        message: payload.message,
        native_language: payload.nativeLanguage,
        current_page: payload.currentPage,
        selected_text: payload.selectedText,
      }),
    })

    if (!res.ok || !res.body) {
      throw new Error(`AI Tutor request failed (${res.status})`)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const parts = buffer.split('\n\n')
      buffer = parts.pop() || ''

      for (const rawEvent of parts) {
        const lines = rawEvent.split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const jsonStr = line.slice(6).trim()
          if (!jsonStr || jsonStr === '[DONE]') continue
          try {
            const event = JSON.parse(jsonStr)
            if (event.type === 'meta') {
              handlers.onMeta?.({
                citations: event.citations,
                grounding: event.grounding,
              })
            } else if (event.type === 'token' && event.content) {
              handlers.onToken(event.content)
            } else if (event.type === 'error') {
              throw new Error(event.message || 'Streaming error')
            }
          } catch (err) {
            if (err instanceof Error && err.message !== 'Unexpected end of JSON input') {
              throw err
            }
          }
        }
      }
    }
    handlers.onDone?.()
  },

  async getAnalytics(): Promise<AnalyticsSummary> {
    return request<AnalyticsSummary>('/analytics/summary')
  },
}

import { useEffect, useRef, useState } from 'react'
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { MarkdownMessage } from '@/components/MarkdownMessage'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Input'
import { useApp } from '@/context/AppContext'
import { api } from '@/services/api'
import { Book, ChatMessage, NativeLanguage } from '@/types'
import { cn } from '@/lib/utils'

const SUGGESTED_QUESTIONS = [
  'Summarize this page.',
  'Explain the code on this page.',
  'Quiz me on this page.',
  'Explain this topic in simple English.',
  'Translate this paragraph into Marathi.',
  'Give me a real-life example.',
]

interface AiTutorPanelProps {
  book: Book | null
  currentPage?: number
  selectedContext?: string
  compact?: boolean
  theme?: 'light' | 'sepia' | 'dark' | 'slate'
  externalPrompt?: { id: number; prompt: string; contextText?: string } | null
}

function buildOfflineRagDemoReply(
  query: string,
  book: Book,
  nativeLanguage: NativeLanguage,
  currentPage?: number
): { content: string; pageRef: number } {
  const pageIdx = Math.max(0, (currentPage || book.currentPage || 1) - 1)
  const page = book.pages[pageIdx] || book.pages[0]
  const excerpt = page?.text?.slice(0, 260) || ''
  const lower = query.toLowerCase()

  if (lower.includes('marathi') || lower.includes('translate')) {
    return {
      pageRef: page?.pageNumber || 1,
      content:
        `### Offline Preview (${nativeLanguage})\n\n` +
        `> "${excerpt.slice(0, 180)}..."\n\n` +
        `या उताऱ्यात लेखक स्पष्ट करतात की लक्षपूर्वक आणि संयमाने वाचन केल्यास अवघड इंग्रजी शब्दही सहज समजू शकतात.\n\n` +
        `**Book Reference:** Page ${page?.pageNumber || 1}\n\n` +
        `*(Connect the FastAPI backend with \`GROQ_API_KEY\` for live Groq + RAG answers.)*`,
    }
  }

  return {
    pageRef: page?.pageNumber || 1,
    content:
      `### Offline Preview\n\n` +
      `Live Groq AI responses require an active internet connection and backend server.\n\n` +
      `**Book Reference:** Page ${page?.pageNumber || 1} — "${excerpt.slice(0, 150)}..."`,
  }
}

export function AiTutorPanel({
  book,
  currentPage,
  selectedContext,
  compact = false,
  theme = 'light',
  externalPrompt,
}: AiTutorPanelProps) {
  const {
    settings,
    isOnline,
    backendStatus,
    getChatHistory,
    saveLocalChatHistory,
    clearChatHistory,
  } = useApp()

  const isDark = theme === 'dark' || theme === 'slate'

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const endRef = useRef<HTMLDivElement | null>(null)
  const lastExternalIdRef = useRef<number>(0)
  const activeBookIdRef = useRef<string | undefined>(book?.id)
  activeBookIdRef.current = book?.id

  useEffect(() => {
    if (!externalPrompt || externalPrompt.id === lastExternalIdRef.current) return
    lastExternalIdRef.current = externalPrompt.id
    if (!sending && book) {
      void sendMessage(externalPrompt.prompt)
    }
  }, [externalPrompt])

  useEffect(() => {
    setError(null)
    if (!book) {
      setMessages([])
      return
    }
    const targetBookId = book.id
    let active = true
    setMessages([])
    setLoadingHistory(true)
    getChatHistory(targetBookId)
      .then((hist) => {
        if (active && activeBookIdRef.current === targetBookId) {
          setMessages(hist)
        }
      })
      .finally(() => {
        if (active && activeBookIdRef.current === targetBookId) {
          setLoadingHistory(false)
        }
      })
    return () => {
      active = false
    }
  }, [book?.id])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const streamQuestion = async (
    question: string,
    baseMessages: ChatMessage[],
    assistantId: string
  ) => {
    if (!book) return

    const activePageObj = book.pages[(currentPage || book.currentPage || 1) - 1]
    const lowerQ = question.toLowerCase()
    const isDeictic =
      lowerQ.includes('this page') ||
      lowerQ.includes('this paragraph') ||
      lowerQ.includes('this chapter') ||
      lowerQ.includes('this sentence') ||
      lowerQ.includes('this topic') ||
      lowerQ.includes('summarize') ||
      lowerQ.includes('translate')

    const effectiveContext =
      selectedContext || (isDeictic ? activePageObj?.text?.slice(0, 1400) : undefined)

    const requestBookId = book.id
    setSending(true)
    setError(null)

    try {
      if (isOnline && backendStatus.online) {
        let acc = ''
        let metaCitations: ChatMessage['citations']
        let metaGrounding: ChatMessage['grounding']

        await api.streamChat(
          {
            bookId: requestBookId,
            message: question,
            nativeLanguage: settings.nativeLanguage,
            currentPage: currentPage || book.currentPage,
            selectedText: effectiveContext,
          },
          {
            onMeta: (meta) => {
              if (activeBookIdRef.current !== requestBookId) return
              metaCitations = meta.citations
              metaGrounding = meta.grounding
            },
            onToken: (token) => {
              if (activeBookIdRef.current !== requestBookId) return
              acc += token
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: acc,
                        citations: metaCitations,
                        grounding: metaGrounding,
                      }
                    : m
                )
              )
            },
          }
        )

        if (activeBookIdRef.current !== requestBookId) return

        setMessages((prev) => {
          const finalized = prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: acc || 'No response received.',
                  citations: metaCitations,
                  grounding: metaGrounding,
                  isStreaming: false,
                }
              : m
          )
          saveLocalChatHistory(requestBookId, finalized)
          return finalized
        })
      } else {
        const simulated = buildOfflineRagDemoReply(
          question,
          book,
          settings.nativeLanguage,
          currentPage
        )
        const words = simulated.content.split(' ')
        let currentText = ''
        for (let i = 0; i < words.length; i++) {
          currentText += (i === 0 ? '' : ' ') + words[i]
          const snapshot = currentText
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: snapshot,
                    grounding: 'demo',
                    citations: [{ pageNumber: simulated.pageRef, excerpt: '' }],
                  }
                : m
            )
          )
          await new Promise((r) => setTimeout(r, 12))
        }
        setMessages((prev) => {
          const finalized = prev.map((m) =>
            m.id === assistantId ? { ...m, isStreaming: false } : m
          )
          saveLocalChatHistory(book.id, finalized)
          return finalized
        })
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach AI Tutor.'
      setError(errMsg)
      setMessages(baseMessages.filter((m) => m.id !== assistantId))
    } finally {
      setSending(false)
    }
  }

  const sendMessage = async (textOverride?: string) => {
    if (!book) return
    const question = (textOverride ?? input).trim()
    if (!question || sending) return

    if (!textOverride) setInput('')

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      createdAt: new Date().toISOString(),
    }

    const assistantId = `a-${Date.now() + 1}`
    const placeholderMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
      isStreaming: true,
    }

    const nextBase = [...messages, userMsg, placeholderMsg]
    setMessages(nextBase)
    await streamQuestion(question, nextBase, assistantId)
  }

  const handleRegenerate = async (assistantIndex: number) => {
    if (!book || sending) return
    // Find the user prompt directly preceding this assistant message
    let promptText = ''
    for (let i = assistantIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        promptText = messages[i].content
        break
      }
    }
    if (!promptText) return

    const assistantId = messages[assistantIndex].id
    const updatedBase = messages.map((m, idx) =>
      idx === assistantIndex
        ? { ...m, content: '', citations: [], isStreaming: true }
        : m
    )
    setMessages(updatedBase)
    await streamQuestion(promptText, updatedBase, assistantId)
  }

  const handleClear = async () => {
    if (!book) return
    await clearChatHistory(book.id)
    setMessages([])
  }

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1500)
  }

  if (!book) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center">
        <Bot className="h-8 w-8 text-slate-300" />
        <p className="mt-2 text-sm font-medium text-slate-700">No book selected</p>
        <p className="mt-1 text-xs text-slate-500">
          Upload or select a book from your library to ask your AI Tutor questions.
        </p>
      </div>
    )
  }

  return (
    <div className={cn('flex h-full flex-col', isDark ? 'bg-[#161922] text-slate-100' : 'bg-white')}>
      {/* Header */}
      <div
        className={cn(
          'flex items-center justify-between border-b px-4 py-3',
          isDark ? 'border-slate-800' : 'border-slate-100'
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className={cn('text-sm font-semibold truncate', isDark ? 'text-slate-100' : 'text-slate-900')}>
              AI Reading Tutor
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">
            {!isOnline
              ? 'Offline — AI Tutor requires an internet connection'
              : 'Book-grounded answers & explanations'}
          </p>
        </div>
        {messages.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
            title="Clear conversation"
            className="text-slate-500 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {loadingHistory ? (
          <div className="flex items-center justify-center py-8 text-xs text-slate-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading conversation…
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4">
            <div
              className={cn(
                'rounded-xl border p-3.5 text-xs leading-relaxed',
                isDark
                  ? 'border-indigo-500/30 bg-indigo-500/10 text-slate-200'
                  : 'border-indigo-100 bg-indigo-50/60 text-slate-700'
              )}
            >
              Ask any question about <span className="font-semibold">{book.title}</span> or
              concepts inside it. Responses use structured sections, tables, examples, and cite
              relevant pages clearly.
            </div>
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Quick-Reply Chips
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(compact ? SUGGESTED_QUESTIONS.slice(0, 5) : SUGGESTED_QUESTIONS).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-left text-xs transition',
                      isDark
                        ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:border-indigo-500/60 hover:bg-indigo-500/20'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                    )}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div
              key={msg.id}
              className={cn(
                'flex flex-col gap-1.5',
                msg.role === 'user' ? 'items-end' : 'items-start'
              )}
            >
              {msg.role === 'user' ? (
                <div className="max-w-[88%] rounded-2xl rounded-br-sm bg-indigo-600 px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                  {msg.content}
                </div>
              ) : msg.grounding === 'not_found' && !msg.isStreaming ? (
                <div className="w-full max-w-[96%] rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-950">
                  <p className="font-semibold text-amber-900">Not found in your book</p>
                  <p className="mt-1 text-amber-800">{msg.content}</p>
                </div>
              ) : (
                <div className="w-full max-w-[96%] rounded-2xl rounded-bl-sm border border-slate-200/80 bg-slate-50/90 px-4 py-3 text-slate-900">
                  {msg.content ? (
                    <MarkdownMessage content={msg.content} />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                      Searching uploaded book &amp; verifying answer support…
                    </span>
                  )}
                </div>
              )}

              {msg.role === 'assistant' && !msg.isStreaming && msg.content && (
                <div className="flex flex-wrap items-center gap-2 px-1">
                  {msg.grounding && (
                    <Badge
                      variant={
                        msg.grounding === 'book'
                          ? 'emerald'
                          : msg.grounding === 'partial'
                            ? 'amber'
                            : msg.grounding === 'not_found'
                              ? 'secondary'
                              : msg.grounding === 'demo'
                                ? 'amber'
                                : 'indigo'
                      }
                      className="text-[10px] py-0"
                    >
                      {msg.grounding === 'book'
                        ? 'Answer from your book'
                        : msg.grounding === 'partial'
                          ? 'Partially available in your book'
                          : msg.grounding === 'not_found'
                            ? 'Not found in your book'
                            : msg.grounding === 'demo'
                              ? 'Offline Preview'
                              : 'Answer from your book'}
                    </Badge>
                  )}

                  {msg.grounding !== 'not_found' &&
                    msg.citations &&
                    msg.citations.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                        <BookOpen className="h-3 w-3 text-indigo-500" />
                        Source:{' '}
                        {[...new Set(msg.citations.map((c) => c.pageNumber))]
                          .sort((a, b) => a - b)
                          .map((p) => `Page ${p}`)
                          .join(', ')}
                      </span>
                    )}

                  {msg.grounding !== 'not_found' && (
                    <>
                      <button
                        onClick={() => void handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        title="Copy answer"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => void handleRegenerate(idx)}
                        disabled={sending}
                        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
                        title="Regenerate answer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Regenerate
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div className="mx-4 mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Quick-Reply Chips + Input */}
      <div className={cn('border-t p-3 space-y-2', isDark ? 'border-slate-800' : 'border-slate-100')}>
        {messages.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {['Summarize this page', 'Explain simpler', 'Quiz me', `Translate to ${settings.nativeLanguage}`].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendMessage(chip)}
                  className={cn(
                    'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-40',
                    isDark
                      ? 'border-slate-700 bg-slate-800 text-slate-300 hover:border-indigo-500/60 hover:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
                  )}
                >
                  {chip}
                </button>
              )
            )}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void sendMessage()
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about this page, code, or concept..."
            className={cn(
              'h-10 flex-1 rounded-xl border px-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20',
              isDark
                ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500 focus:bg-slate-900'
                : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:bg-white'
            )}
          />
          <Button type="submit" size="icon" disabled={!input.trim() || sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  )
}

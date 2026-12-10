export interface TTSVoiceOption {
  id: string
  name: string
  lang: string
}

export interface WordTimingRange {
  wordIndex: number
  startChar: number
  endChar: number
  word: string
}

export interface TTSSpeakOptions {
  text: string
  rate: number
  voiceId?: string
  onWordBoundary?: (wordIndex: number, charIndex: number) => void
  onEnd?: () => void
  onError?: (message: string) => void
}

/**
 * Provider-agnostic TTS interface so Web Speech API can later be swapped
 * for a cloud TTS provider returning accurate word-level timestamps.
 */
export interface TTSProvider {
  isSupported(): boolean
  getVoices(): TTSVoiceOption[]
  speak(options: TTSSpeakOptions): void
  pause(): void
  resume(): void
  stop(): void
}

export function tokenizeSentenceWords(sentence: string): WordTimingRange[] {
  const results: WordTimingRange[] = []
  const regex = /\S+/g
  let match: RegExpExecArray | null
  let idx = 0
  while ((match = regex.exec(sentence)) !== null) {
    results.push({
      wordIndex: idx,
      startChar: match.index,
      endChar: match.index + match[0].length,
      word: match[0],
    })
    idx += 1
  }
  return results
}

export class WebSpeechTTSProvider implements TTSProvider {
  private currentUtterance: SpeechSynthesisUtterance | null = null
  private fallbackTimer: number | null = null
  private receivedNativeBoundary = false
  private sessionToken = 0

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window
  }

  getVoices(): TTSVoiceOption[] {
    if (!this.isSupported()) return []
    const voices = window.speechSynthesis.getVoices()
    const englishFirst = [...voices].sort((a, b) => {
      const aEn = a.lang.toLowerCase().startsWith('en') ? 0 : 1
      const bEn = b.lang.toLowerCase().startsWith('en') ? 0 : 1
      return aEn - bEn
    })
    return englishFirst.map((v) => ({
      id: v.voiceURI,
      name: `${v.name} (${v.lang})`,
      lang: v.lang,
    }))
  }

  private clearFallbackTimer() {
    if (this.fallbackTimer !== null) {
      window.clearInterval(this.fallbackTimer)
      this.fallbackTimer = null
    }
  }

  speak(options: TTSSpeakOptions): void {
    this.stop()
    if (!this.isSupported()) {
      options.onError?.('Web Speech API is not supported in this browser.')
      return
    }

    const token = ++this.sessionToken
    this.receivedNativeBoundary = false

    const utterance = new SpeechSynthesisUtterance(options.text)
    utterance.rate = Math.min(2.0, Math.max(0.5, options.rate))
    utterance.lang = 'en-US'

    if (options.voiceId) {
      const match = window.speechSynthesis
        .getVoices()
        .find((v) => v.voiceURI === options.voiceId)
      if (match) utterance.voice = match
    }

    const words = tokenizeSentenceWords(options.text)

    utterance.onboundary = (event: SpeechSynthesisEvent) => {
      if (token !== this.sessionToken) return
      if (event.name === 'word' || typeof event.charIndex === 'number') {
        this.receivedNativeBoundary = true
        this.clearFallbackTimer()
        const charIdx = event.charIndex ?? 0
        const found = words.find(
          (w) => charIdx >= w.startChar && charIdx <= w.endChar
        ) || words.find((w) => w.startChar >= charIdx)
        if (found) {
          options.onWordBoundary?.(found.wordIndex, charIdx)
        }
      }
    }

    utterance.onend = () => {
      if (token !== this.sessionToken) return
      this.clearFallbackTimer()
      options.onEnd?.()
    }

    utterance.onerror = (event) => {
      if (token !== this.sessionToken) return
      this.clearFallbackTimer()
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        options.onError?.(`Speech playback error: ${event.error}`)
      }
    }

    this.currentUtterance = utterance
    window.speechSynthesis.speak(utterance)

    // Fallback estimator when a browser voice does not emit word boundary events
    if (words.length > 0) {
      options.onWordBoundary?.(0, 0)
      let estimatedIdx = 0
      const msPerWord = Math.max(160, Math.round(350 / Math.max(0.5, options.rate)))
      this.fallbackTimer = window.setInterval(() => {
        if (token !== this.sessionToken || this.receivedNativeBoundary) {
          this.clearFallbackTimer()
          return
        }
        if (window.speechSynthesis.paused) return
        estimatedIdx += 1
        if (estimatedIdx < words.length) {
          options.onWordBoundary?.(estimatedIdx, words[estimatedIdx].startChar)
        } else {
          this.clearFallbackTimer()
        }
      }, msPerWord)
    }
  }

  pause(): void {
    if (this.isSupported()) {
      window.speechSynthesis.pause()
    }
  }

  resume(): void {
    if (this.isSupported()) {
      window.speechSynthesis.resume()
    }
  }

  stop(): void {
    this.sessionToken += 1
    this.clearFallbackTimer()
    this.currentUtterance = null
    if (this.isSupported()) {
      window.speechSynthesis.cancel()
    }
  }
}

export const ttsProvider: TTSProvider = new WebSpeechTTSProvider()

export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  const matches = normalized.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)
  return (matches || [normalized]).map((s) => s.trim()).filter(Boolean)
}

import { generateJonobondhuResponse, type NavCard } from './civic-nlp'
import type { ChatAction, StoredMessage } from './chat-session'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
const CHAT_TIMEOUT_MS = 12_000

export interface AskJonobondhuParams {
  text: string
  history: StoredMessage[]
  lang: 'bn' | 'en'
  path?: string
}

export interface AskJonobondhuResponse {
  reply: string
  navCard?: NavCard
  actions?: ChatAction[]
  autoNav?: boolean
  source: 'local' | 'ai' | 'fallback'
  fallbackNote?: string
}

function getLoggedInUserId(): string | null {
  if (typeof window === 'undefined') return null
  try {
    if (localStorage.getItem('dishari_logged_in') !== 'true') return null
    const raw = localStorage.getItem('dishari_user')
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && Number.isInteger(Number(parsed.id)) && Number(parsed.id) > 0) {
      return String(parsed.id)
    }
    return null
  } catch {
    return null
  }
}

export async function askJonobondhu({
  text,
  history,
  lang,
  path,
}: AskJonobondhuParams): Promise<AskJonobondhuResponse> {
  // 1. Fast path: explicit navigation command ("নিয়ে যাও" / "take me to ...")
  const localFast = generateJonobondhuResponse(text, lang)
  if (localFast.autoNav && localFast.navCard) {
    return {
      reply: localFast.reply,
      navCard: localFast.navCard,
      autoNav: true,
      source: 'local',
    }
  }

  // 2. LLM path via server endpoint (12s timeout)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS)

  try {
    const userId = getLoggedInUserId()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (userId) headers['x-user-id'] = userId

    const recentHistory = history
      .filter((m) => !m.id.startsWith('welcome'))
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'ai' ? ('assistant' as const) : ('user' as const),
        text: m.text,
      }))

    const res = await fetch(`${API_BASE}/chat/jonobondhu`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        message: text,
        lang,
        history: recentHistory,
        path: path || (typeof window !== 'undefined' ? window.location.pathname : '/'),
      }),
    })

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`)
    }

    const data = await res.json()
    if (!data || typeof data.reply !== 'string' || !data.reply.trim()) {
      throw new Error('Empty AI reply')
    }

    const isFallback = data.source === 'fallback'
    return {
      reply: data.reply,
      navCard: data.navCard,
      actions: Array.isArray(data.actions) ? data.actions : undefined,
      autoNav: false,
      source: isFallback ? 'fallback' : 'ai',
      fallbackNote: isFallback ? 'সীমিত মোডে উত্তর দেওয়া হচ্ছে' : undefined,
    }
  } catch {
    // 3. Client fallback when server fails, times out, or offline
    return {
      reply: localFast.reply,
      navCard: localFast.navCard,
      autoNav: false,
      source: 'fallback',
      fallbackNote: 'সীমিত মোডে উত্তর দেওয়া হচ্ছে',
    }
  } finally {
    clearTimeout(timer)
  }
}

export async function askJonobondhuStream(
  params: AskJonobondhuParams & { onDelta?: (partialText: string) => void }
): Promise<AskJonobondhuResponse> {
  const { text, history, lang, path, onDelta } = params
  const localFast = generateJonobondhuResponse(text, lang)
  if (localFast.autoNav && localFast.navCard) {
    return {
      reply: localFast.reply,
      navCard: localFast.navCard,
      autoNav: true,
      source: 'local',
    }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS)

  try {
    const userId = getLoggedInUserId()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (userId) headers['x-user-id'] = userId

    const recentHistory = history
      .filter((m) => !m.id.startsWith('welcome'))
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'ai' ? ('assistant' as const) : ('user' as const),
        text: m.text,
      }))

    const res = await fetch(`${API_BASE}/chat/jonobondhu/stream`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        message: text,
        lang,
        history: recentHistory,
        path: path || (typeof window !== 'undefined' ? window.location.pathname : '/'),
      }),
    })

    if (!res.ok || !res.body) {
      throw new Error(`HTTP ${res.status}`)
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let accumulated = ''
    let donePayload: any = null

    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const frames = buffer.split('\n\n')
      buffer = frames.pop() ?? ''

      for (const frame of frames) {
        const lines = frame.split('\n')
        let eventName = 'message'
        let dataLine = ''
        for (const line of lines) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim()
          else if (line.startsWith('data:')) dataLine += line.slice(5).trim()
        }
        if (!dataLine) continue
        try {
          const parsed = JSON.parse(dataLine)
          if (eventName === 'delta' && typeof parsed.delta === 'string') {
            accumulated += parsed.delta
            onDelta?.(accumulated)
          } else if (eventName === 'done') {
            donePayload = parsed
          }
        } catch {
          // ignore malformed frame
        }
      }
    }

    const finalReply = (donePayload?.reply || accumulated).trim()
    if (!finalReply) throw new Error('Empty SSE reply')

    const isFallback = donePayload?.source === 'fallback'
    return {
      reply: finalReply,
      navCard: donePayload?.navCard,
      actions: Array.isArray(donePayload?.actions) ? donePayload.actions : undefined,
      autoNav: false,
      source: isFallback ? 'fallback' : 'ai',
      fallbackNote: isFallback ? 'সীমিত মোডে উত্তর দেওয়া হচ্ছে' : undefined,
    }
  } catch {
    return {
      reply: localFast.reply,
      navCard: localFast.navCard,
      autoNav: false,
      source: 'fallback',
      fallbackNote: 'সীমিত মোডে উত্তর দেওয়া হচ্ছে',
    }
  } finally {
    clearTimeout(timer)
  }
}

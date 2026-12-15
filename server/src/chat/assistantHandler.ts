import { callGemini } from './llm/gemini.js'
import { callGroq } from './llm/groq.js'
import { trimChatHistory, MAX_USER_MESSAGE_CHARS } from './handler.js'
import { buildExtensionGuideSystemPrompt, type PageSnapshotInput } from './systemPrompt.js'
import type { ChatHistoryItem, ChatLang, FetchLike, LlmMessage, LlmProvider, LlmTurnResult, ToolDeclaration } from './types.js'

const MAX_TOOL_ROUNDS = 2
const MAX_SNAPSHOT_FIELDS = 60
const MAX_SNAPSHOT_BUTTONS = 30
const MAX_SNAPSHOT_LINKS = 20
const MAX_SNAPSHOT_MESSAGES = 20

export const HIGHLIGHT_TOOL_DECLARATIONS: ToolDeclaration[] = [
  {
    name: 'highlight_element',
    description:
      'Highlight a single element on the current page to guide the user where to look or click. Only pass a ref ID (e.g., "e1") that exists in the page snapshot.',
    parameters: {
      type: 'object',
      properties: {
        ref: {
          type: 'string',
          description: 'Snapshot element reference ID such as "e1", "e2", etc.',
        },
      },
      required: ['ref'],
    },
  },
]

export function redactPiiFromText(text: string): string {
  if (!text) return ''
  return text
    // 10, 13, 17 digit NID/BRN numbers (ASCII or Bangla digits)
    .replace(/(^|\D)(?:\d{10}|\d{13}|\d{17})(?=\D|$)/g, '$1[REDACTED_ID]')
    .replace(/(^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?=[^\u09E6-\u09EF]|$)/g, '$1[REDACTED_ID]')
    // Bangladesh phone numbers
    .replace(/(?:\+?8801|01)[3-9]\d{8}\b/g, '[REDACTED_PHONE]')
    // Emails
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
}

const SENSITIVE_FIELD_RE = /password|passwd|otp|pin|cvv|card|payment|captcha|recaptcha/i

export function sanitizeSnapshot(raw: unknown): {
  snapshot: PageSnapshotInput
  validRefs: Set<string>
} {
  const obj = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {}
  const validRefs = new Set<string>()

  const cleanStr = (v: unknown, max = 200): string => {
    if (typeof v !== 'string') return ''
    return redactPiiFromText(v.trim()).slice(0, max)
  }

  const rawUrl = typeof obj.url === 'string' ? obj.url.trim().slice(0, 500) : ''
  let safeUrl = ''
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl)
      safeUrl = `${parsed.origin}${parsed.pathname}`
    } catch {
      safeUrl = ''
    }
  }

  const headings = Array.isArray(obj.headings)
    ? obj.headings.slice(0, 12).map((h) => cleanStr(h, 140)).filter(Boolean)
    : []

  const fields: PageSnapshotInput['fields'] = []
  if (Array.isArray(obj.fields)) {
    for (const item of obj.fields.slice(0, MAX_SNAPSHOT_FIELDS)) {
      if (!item || typeof item !== 'object') continue
      const f = item as Record<string, unknown>
      const ref = typeof f.ref === 'string' ? f.ref.trim() : ''
      const label = cleanStr(f.label, 120)
      const type = typeof f.type === 'string' ? f.type.trim().slice(0, 40) : 'text'
      if (!/^e\d{1,4}$/.test(ref)) continue
      if (SENSITIVE_FIELD_RE.test(type) || SENSITIVE_FIELD_RE.test(label)) continue
      validRefs.add(ref)
      fields.push({
        ref,
        label,
        type,
        required: Boolean(f.required),
        filled: Boolean(f.filled),
        ...(typeof f.error === 'string' && f.error.trim() ? { error: cleanStr(f.error, 140) } : {}),
      })
    }
  }

  const buttons: PageSnapshotInput['buttons'] = []
  if (Array.isArray(obj.buttons)) {
    for (const item of obj.buttons.slice(0, MAX_SNAPSHOT_BUTTONS)) {
      if (!item || typeof item !== 'object') continue
      const b = item as Record<string, unknown>
      const ref = typeof b.ref === 'string' ? b.ref.trim() : ''
      const text = cleanStr(b.text, 80)
      if (!/^e\d{1,4}$/.test(ref) || !text) continue
      validRefs.add(ref)
      buttons.push({ ref, text })
    }
  }

  const links: PageSnapshotInput['links'] = []
  if (Array.isArray(obj.links)) {
    for (const item of obj.links.slice(0, MAX_SNAPSHOT_LINKS)) {
      if (!item || typeof item !== 'object') continue
      const l = item as Record<string, unknown>
      const ref = typeof l.ref === 'string' ? l.ref.trim() : ''
      const text = cleanStr(l.text, 80)
      if (!/^e\d{1,4}$/.test(ref) || !text) continue
      validRefs.add(ref)
      links.push({ ref, text })
    }
  }

  const messages = Array.isArray(obj.messages)
    ? obj.messages.slice(0, MAX_SNAPSHOT_MESSAGES).map((m) => cleanStr(m, 180)).filter(Boolean)
    : []

  return {
    snapshot: {
      url: safeUrl,
      title: cleanStr(obj.title, 160),
      ...(typeof obj.stepHeading === 'string' && obj.stepHeading.trim()
        ? { stepHeading: cleanStr(obj.stepHeading, 140) }
        : {}),
      ...(typeof obj.progressText === 'string' && obj.progressText.trim()
        ? { progressText: cleanStr(obj.progressText, 80) }
        : {}),
      headings,
      fields,
      buttons,
      links,
      messages,
    },
    validRefs,
  }
}

export interface ExtensionAssistantInput {
  message: string
  lang: ChatLang
  history?: ChatHistoryItem[]
  serviceSlug?: string | null
  snapshot: unknown
  userId: number
}

export interface ExtensionAssistantResult {
  reply: string
  highlightRef?: string
  source: 'ai' | 'fallback'
  provider: LlmProvider
}

export interface ExtensionAssistantDeps {
  fetchImpl?: FetchLike
  queryFn?: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>
  geminiCaller?: typeof callGemini
  groqCaller?: typeof callGroq
}

async function runGuideProvider(
  providerName: 'gemini' | 'groq',
  caller: typeof callGemini | typeof callGroq,
  systemPrompt: string,
  baseMessages: LlmMessage[],
  validRefs: Set<string>,
  deps: ExtensionAssistantDeps
): Promise<{ reply: string; highlightRef?: string }> {
  const messages: LlmMessage[] = [...baseMessages]
  let highlightRef: string | undefined

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const turn: LlmTurnResult = await caller({
      systemPrompt,
      messages,
      tools: round < MAX_TOOL_ROUNDS ? HIGHLIGHT_TOOL_DECLARATIONS : [],
      fetchImpl: deps.fetchImpl,
    })

    if (!turn.toolCalls.length) {
      if (!turn.text) {
        throw new Error(`${providerName} returned empty final text`)
      }
      return { reply: turn.text, highlightRef }
    }

    messages.push({
      role: 'assistant',
      text: turn.text,
      toolCalls: turn.toolCalls,
    })

    for (const tc of turn.toolCalls) {
      let toolResult: Record<string, unknown> = { ok: false, error: 'Unsupported tool' }
      if (tc.name === 'highlight_element') {
        const ref = typeof tc.args?.ref === 'string' ? tc.args.ref.trim() : ''
        if (ref && validRefs.has(ref)) {
          highlightRef = ref
          toolResult = { ok: true, ref }
        } else {
          toolResult = { ok: false, error: 'Unknown element ref; do not invent refs' }
        }
      }
      messages.push({
        role: 'tool',
        toolCallId: tc.id,
        name: tc.name,
        result: toolResult,
      })
    }
  }

  throw new Error(`${providerName} exceeded max tool rounds`)
}

function buildDeterministicGuideFallback(snapshot: PageSnapshotInput, lang: ChatLang): ExtensionAssistantResult {
  const isBn = lang === 'bn'
  const firstEmpty = snapshot.fields.find((f) => !f.filled && f.label)
  const firstButton = snapshot.buttons[0]

  if (firstEmpty) {
    return {
      reply: isBn
        ? `এখন "${firstEmpty.label}" ঘরটি পূরণ করুন${firstButton ? `, তারপর "${firstButton.text}" বোতামে ক্লিক করুন।` : '।'}`
        : `Fill in the "${firstEmpty.label}" field${firstButton ? `, then click "${firstButton.text}".` : '.'}`,
      highlightRef: firstEmpty.ref,
      source: 'fallback',
      provider: 'fallback',
    }
  }

  if (firstButton) {
    return {
      reply: isBn
        ? `এই ধাপের তথ্য যাচাই করে "${firstButton.text}" বোতামে ক্লিক করুন।`
        : `Review this step and click "${firstButton.text}".`,
      highlightRef: firstButton.ref,
      source: 'fallback',
      provider: 'fallback',
    }
  }

  return {
    reply: isBn
      ? 'এই পেজের নির্দেশনা দেখে প্রয়োজনীয় তথ্য পূরণ করুন এবং পরবর্তী ধাপে যান।'
      : 'Follow the instructions on this page, complete the required fields, and proceed to the next step.',
    source: 'fallback',
    provider: 'fallback',
  }
}

export async function handleExtensionAssistantChat(
  input: ExtensionAssistantInput,
  deps: ExtensionAssistantDeps = {}
): Promise<ExtensionAssistantResult> {
  const aiEnabled = process.env.AI_CHAT_ENABLED !== 'false'
  const { snapshot, validRefs } = sanitizeSnapshot(input.snapshot)

  if (!aiEnabled) {
    return buildDeterministicGuideFallback(snapshot, input.lang)
  }

  let serviceDetails: Record<string, any> | null = null
  const cleanSlug =
    typeof input.serviceSlug === 'string' && /^[a-z0-9-]+$/.test(input.serviceSlug.trim())
      ? input.serviceSlug.trim()
      : null

  if (cleanSlug && deps.queryFn) {
    try {
      const res = await deps.queryFn(
        `SELECT slug, name_bn, name_en, official_url, fee, required_docs, steps
         FROM services WHERE slug = $1 LIMIT 1`,
        [cleanSlug]
      )
      serviceDetails = res.rows[0] ?? null
    } catch {
      serviceDetails = null
    }
  }

  const systemPrompt = buildExtensionGuideSystemPrompt({
    lang: input.lang,
    serviceSlug: cleanSlug,
    serviceDetails,
    snapshot,
  })

  const safeUserMessage = redactPiiFromText(input.message.trim().slice(0, MAX_USER_MESSAGE_CHARS))
  const history = trimChatHistory(input.history)
  const baseMessages: LlmMessage[] = [
    ...history.map((h) => ({ role: h.role, text: redactPiiFromText(h.text) }) as LlmMessage),
    { role: 'user', text: safeUserMessage },
  ]

  const geminiCaller = deps.geminiCaller ?? callGemini
  const groqCaller = deps.groqCaller ?? callGroq

  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await runGuideProvider('gemini', geminiCaller, systemPrompt, baseMessages, validRefs, deps)
      return {
        reply: res.reply,
        ...(res.highlightRef ? { highlightRef: res.highlightRef } : {}),
        source: 'ai',
        provider: 'gemini',
      }
    } catch {
      // Fall through to Groq
    }
  }

  if (process.env.GROQ_API_KEY) {
    try {
      const res = await runGuideProvider('groq', groqCaller, systemPrompt, baseMessages, validRefs, deps)
      return {
        reply: res.reply,
        ...(res.highlightRef ? { highlightRef: res.highlightRef } : {}),
        source: 'ai',
        provider: 'groq',
      }
    } catch {
      // Fall through to deterministic fallback
    }
  }

  return buildDeterministicGuideFallback(snapshot, input.lang)
}

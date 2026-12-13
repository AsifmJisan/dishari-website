import { callGemini } from './llm/gemini.js'
import { callGroq } from './llm/groq.js'
import { buildSystemPrompt } from './systemPrompt.js'
import { CHAT_TOOL_DECLARATIONS, executeChatTool } from './tools.js'
import type {
  ChatAction,
  ChatHistoryItem,
  ChatLang,
  FetchLike,
  LlmMessage,
  LlmProvider,
  LlmTurnResult,
  NavCard,
} from './types.js'

const MAX_HISTORY_MESSAGES = 10
const MAX_HISTORY_CHARS = 12_000 // ~3,000 tokens
const MAX_TOOL_ROUNDS = 3
export const MAX_USER_MESSAGE_CHARS = 1_000

export function trimChatHistory(history: unknown): ChatHistoryItem[] {
  if (!Array.isArray(history)) return []

  const valid: ChatHistoryItem[] = []
  for (const item of history) {
    if (!item || typeof item !== 'object') continue
    const role = (item as any).role === 'assistant' ? 'assistant' : (item as any).role === 'user' ? 'user' : null
    const text = typeof (item as any).text === 'string' ? (item as any).text.trim() : ''
    if (role && text) {
      valid.push({ role, text: text.slice(0, 2_000) })
    }
  }

  const recent = valid.slice(-MAX_HISTORY_MESSAGES)
  const kept: ChatHistoryItem[] = []
  let totalChars = 0

  for (let i = recent.length - 1; i >= 0; i--) {
    const entry = recent[i]
    if (totalChars + entry.text.length > MAX_HISTORY_CHARS) break
    kept.unshift(entry)
    totalChars += entry.text.length
  }

  return kept
}

export function runKeywordFallback(message: string, lang: ChatLang): { reply: string; navCard?: NavCard } {
  const isBn = lang === 'bn'
  const lower = message.trim().toLowerCase()

  if (/hsc|ssc|result|admit|রেজাল্ট|ফলাফল|এডমিট|রোল|মার্কশিট/i.test(lower)) {
    return {
      reply: isBn
        ? 'আমি আপনার পরীক্ষার ফলাফল সংগ্রহে সম্পূর্ণ সহায়তা করতে পারি। আপনি চ্যাটের নিচ থেকে 📎 বোতাম চেপে আপনার এইচএসসি/এসএসসি অ্যাডমিট কার্ডের ছবি আপলোড করুন—দিশারীর অপটিক্যাল ক্যারেক্টার রিকগনিশন (OCR) স্বয়ংক্রিয়ভাবে রোল, রেজিস্ট্রেশন নম্বর এবং শিক্ষাবোর্ড শনাক্ত করে ফলাফল নিয়ে আসবে।'
        : 'I can help you fetch your examination results seamlessly! Simply click the 📎 attach button below and upload your HSC/SSC admit card. Dishari AI will extract your Roll, Registration, and Board to retrieve your marksheet.',
      navCard: {
        titleBn: 'এইচএসসি ফলাফল অনুসন্ধান ও লকার',
        titleEn: 'HSC Results & Locker',
        url: '/jonobondhu',
        breadcrumbBn: 'শিক্ষা > ফলাফল',
        breadcrumbEn: 'Education > Results',
      },
    }
  }

  if (/nid|এনআইডি|ভোটার|জাতীয় পরিচয়/i.test(lower)) {
    return {
      reply: isBn
        ? 'এনআইডি সংশোধন বা নতুন ভোটার নিবন্ধনের জন্য নির্বাচন কমিশনের পোর্টাল (services.nidw.gov.bd) প্রযোজ্য। দিশারীর মাধ্যমে আপনার অনলাইন আবেদন ডকেট তৈরি করতে পারেন এবং জন্মনিবন্ধন বা শিক্ষাগত সনদপত্র লকারে সংরক্ষণ করে দ্রুত আপলোড করতে পারেন।'
        : 'For NID corrections or new voter registration, you can use the Election Commission portal (services.nidw.gov.bd). Dishari assists by assembling your document docket with 1-click filing.',
      navCard: {
        titleBn: 'স্মার্ট এনআইডি সেবা',
        titleEn: 'Smart NID Services',
        url: '/services/nid-correction',
        breadcrumbBn: 'নাগরিক সেবা > এনআইডি',
        breadcrumbEn: 'Civil Services > NID',
      },
    }
  }

  if (/passport|পাসপোর্ট|ই-পাসপোর্ট/i.test(lower)) {
    return {
      reply: isBn
        ? 'ই-পাসপোর্টের জন্য epassport.gov.bd-তে আবেদন করতে হয়। সাধারণ পাসপোর্ট (৪৮ পৃষ্ঠা, ৫ বছর) ফি ৪,০২৫ টাকা এবং জরুরি ফি ৬,৩২৫ টাকা। প্রয়োজনীয় ডকুমেন্টস: এনআইডি/জন্মনিবন্ধন, পূর্বের পাসপোর্ট (থাকলে) এবং পেশাগত প্রমাণপত্র।'
        : 'For e-Passport, apply at epassport.gov.bd. Regular 48-page 5-year fee is BDT 4,025 and express is BDT 6,325. Requirements: NID/Birth certificate, old passport (if renewing), and occupation certificate.',
      navCard: {
        titleBn: 'ই-পাসপোর্ট ডকেট ও আবেদন সহায়িকা',
        titleEn: 'e-Passport Docket & Guide',
        url: '/services/passport',
        breadcrumbBn: 'পাসপোর্ট ও ভিসা > ই-পাসপোর্ট',
        breadcrumbEn: 'Passport & Visa > e-Passport',
      },
    }
  }

  if (/birth|জন্মনিবন্ধন|জন্ম নিবন্ধন|bdris|জন্ম সনদ/i.test(lower)) {
    return {
      reply: isBn
        ? 'জন্মনিবন্ধনের নতুন আবেদন বা ইংরেজি সংস্করণের জন্য BDRIS পোর্টালে (bdris.gov.bd) আবেদন করা যায়। হাসপাতালে জন্মের প্রত্যয়নপত্র, ইপিআই টিকা কার্ড ও পিতা-মাতার এনআইডি প্রয়োজন হয়।'
        : "For birth registration, visit bdris.gov.bd. You will need hospital birth certificate, immunization card, and parents' NID copies.",
      navCard: {
        titleBn: 'জন্ম ও মৃত্যু নিবন্ধন সহায়িকা',
        titleEn: 'Birth & Death Registration Guide',
        url: '/services/birth-registration',
        breadcrumbBn: 'নিবন্ধন > জন্মনিবন্ধন',
        breadcrumbEn: 'Registration > Birth',
      },
    }
  }

  if (/locker|লকার|ডকুমেন্ট|সংরক্ষণ/i.test(lower)) {
    return {
      reply: isBn
        ? 'দিশারী সিটিজেন লকারে আপনার এনআইডি, জন্ম সনদ, টিন সার্টিফিকেট এবং শিক্ষাগত মার্কশিট সুরক্ষিত থাকে। যে কোনো সরকারি ফরম পূরণের সময় আপনি ১-ক্লিকে এগুলো স্বয়ংক্রিয়ভাবে সংযুক্ত করতে পারেন।'
        : 'Dishari Citizen Locker securely stores your NID, Birth Certificate, TIN, and Marksheets. You can attach them to government application dockets with a single click.',
      navCard: {
        titleBn: 'নাগরিক ডকুমেন্ট লকার',
        titleEn: 'Citizen Document Locker',
        url: '/dashboard?tab=locker',
        breadcrumbBn: 'ড্যাশবোর্ড > লকার',
        breadcrumbEn: 'Dashboard > Locker',
      },
    }
  }

  return {
    reply: isBn
      ? 'আমি জনবন্ধু, আপনার নাগরিক ডিজিটাল বন্ধু। সরকারি সেবা, ফরম পূরণ, পাসপোর্ট, এনআইডি, জন্মনিবন্ধন কিংবা শিক্ষাবোর্ডের ফলাফল যাচাই—যেকোনো বিষয়ে আপনি আমাকে প্রশ্ন করতে পারেন বা আপনার ডকুমেন্ট আপলোড করতে পারেন।'
      : 'I am Jonobondhu, your civic digital assistant. Ask me anything about government services, e-Passports, NID, birth registration, exam result fetching, or upload your document to get started.',
  }
}

export interface ChatHandlerInput {
  message: string
  lang: ChatLang
  history?: ChatHistoryItem[]
  currentPath?: string
  userId: number | null
}

export interface ChatHandlerResult {
  reply: string
  navCard?: NavCard
  actions?: ChatAction[]
  source: 'ai' | 'fallback'
  provider: LlmProvider
}

export interface ChatHandlerDeps {
  fetchImpl?: FetchLike
  queryFn?: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>
  geminiCaller?: typeof callGemini
  groqCaller?: typeof callGroq
  systemPromptOverride?: string
}

async function runProviderWithTools(
  providerName: 'gemini' | 'groq',
  caller: typeof callGemini | typeof callGroq,
  systemPrompt: string,
  baseMessages: LlmMessage[],
  input: ChatHandlerInput,
  deps: ChatHandlerDeps
): Promise<{
  reply: string
  navCard?: NavCard
  actions: ChatAction[]
  toolsUsed: string[]
  totalInputTokens: number
  totalOutputTokens: number
}> {
  const messages: LlmMessage[] = [...baseMessages]
  let navCard: NavCard | undefined
  const actions: ChatAction[] = []
  const toolsUsed: string[] = []
  let totalInputTokens = 0
  let totalOutputTokens = 0

  for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
    const turn: LlmTurnResult = await caller({
      systemPrompt,
      messages,
      tools: round < MAX_TOOL_ROUNDS ? CHAT_TOOL_DECLARATIONS : [],
      fetchImpl: deps.fetchImpl,
    })

    if (turn.usage?.inputTokens) totalInputTokens += turn.usage.inputTokens
    if (turn.usage?.outputTokens) totalOutputTokens += turn.usage.outputTokens

    if (!turn.toolCalls.length) {
      if (!turn.text) {
        throw new Error(`${providerName} returned empty final text`)
      }
      return {
        reply: turn.text,
        navCard,
        actions,
        toolsUsed,
        totalInputTokens,
        totalOutputTokens,
      }
    }

    messages.push({
      role: 'assistant',
      text: turn.text,
      toolCalls: turn.toolCalls,
    })

    for (const tc of turn.toolCalls) {
      toolsUsed.push(tc.name)
      const toolResult = await executeChatTool(tc.name, tc.args, {
        userId: input.userId,
        lang: input.lang,
        queryFn: deps.queryFn,
        onNavCard: (card) => {
          navCard = card
        },
        onAction: (action) => {
          if (!actions.some((a) => a.type === action.type && a.args?.serviceSlug === action.args?.serviceSlug)) {
            actions.push(action)
          }
        },
      })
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

export async function handleJonobondhuChat(
  input: ChatHandlerInput,
  deps: ChatHandlerDeps = {}
): Promise<ChatHandlerResult> {
  const startedAt = Date.now()
  const aiEnabled = process.env.AI_CHAT_ENABLED !== 'false'

  if (!aiEnabled) {
    const fb = runKeywordFallback(input.message, input.lang)
    logDevMetrics('fallback', Date.now() - startedAt, 0, 0, [])
    return { ...fb, source: 'fallback', provider: 'fallback' }
  }

  const systemPrompt =
    deps.systemPromptOverride ??
    (await buildSystemPrompt({
      lang: input.lang,
      currentPath: input.currentPath,
    }))

  const history = trimChatHistory(input.history)
  const baseMessages: LlmMessage[] = [
    ...history.map((h) => ({ role: h.role, text: h.text }) as LlmMessage),
    { role: 'user', text: input.message },
  ]

  const geminiCaller = deps.geminiCaller ?? callGemini
  const groqCaller = deps.groqCaller ?? callGroq

  // 1. Try Gemini first
  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await runProviderWithTools('gemini', geminiCaller, systemPrompt, baseMessages, input, deps)
      logDevMetrics('gemini', Date.now() - startedAt, res.totalInputTokens, res.totalOutputTokens, res.toolsUsed)
      return {
        reply: res.reply,
        ...(res.navCard ? { navCard: res.navCard } : {}),
        ...(res.actions.length ? { actions: res.actions } : {}),
        source: 'ai',
        provider: 'gemini',
      }
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.warn('[Jonobondhu Chat] Gemini failed:', err instanceof Error ? err.message : 'unknown error')
      }
      // Fall through to Groq
    }
  }

  // 2. Try Groq second
  if (process.env.GROQ_API_KEY) {
    try {
      const res = await runProviderWithTools('groq', groqCaller, systemPrompt, baseMessages, input, deps)
      logDevMetrics('groq', Date.now() - startedAt, res.totalInputTokens, res.totalOutputTokens, res.toolsUsed)
      return {
        reply: res.reply,
        ...(res.navCard ? { navCard: res.navCard } : {}),
        ...(res.actions.length ? { actions: res.actions } : {}),
        source: 'ai',
        provider: 'groq',
      }
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.warn('[Jonobondhu Chat] Groq failed:', err instanceof Error ? err.message : 'unknown error')
      }
      // Fall through to non-AI fallback
    }
  }

  // 3. Non-AI fallback
  const fb = runKeywordFallback(input.message, input.lang)
  logDevMetrics('fallback', Date.now() - startedAt, 0, 0, [])
  return { ...fb, source: 'fallback', provider: 'fallback' }
}

function logDevMetrics(
  provider: LlmProvider,
  latencyMs: number,
  inputTokens: number,
  outputTokens: number,
  toolsUsed: string[]
): void {
  if (process.env.NODE_ENV === 'production') return
  console.log(
    `[Jonobondhu Chat] API=${provider} latencyMs=${latencyMs} tokensIn=${inputTokens} tokensOut=${outputTokens} tools=${toolsUsed.join(',') || 'none'}`
  )
}

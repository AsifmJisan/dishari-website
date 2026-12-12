export type ChatLang = 'bn' | 'en'

export interface ChatHistoryItem {
  role: 'user' | 'assistant'
  text: string
}

export interface NavCard {
  url: string
  titleBn: string
  titleEn: string
  breadcrumbBn: string
  breadcrumbEn: string
}

export type ChatActionType = 'start_autofill' | 'start_result_lookup' | 'open_locker'

export interface ChatAction {
  type: ChatActionType
  label: string
  args?: {
    serviceSlug?: string
  }
}

export interface ToolDeclaration {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface ToolCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export type LlmMessage =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text?: string; toolCalls?: ToolCall[] }
  | { role: 'tool'; toolCallId: string; name: string; result: unknown }

export interface LlmTurnResult {
  text?: string
  toolCalls: ToolCall[]
  usage?: {
    inputTokens?: number
    outputTokens?: number
  }
}

export type LlmProvider = 'gemini' | 'groq' | 'fallback'

export type FetchLike = typeof fetch

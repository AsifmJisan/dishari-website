import type { FetchLike, LlmMessage, LlmTurnResult, ToolCall, ToolDeclaration } from '../types.js'
import { CircuitBreaker, fetchWithTimeoutAndRetry } from './circuitBreaker.js'

const geminiBreaker = new CircuitBreaker(3, 60_000)

export function resetGeminiBreaker(): void {
  geminiBreaker.reset()
}

export function isGeminiBreakerOpen(): boolean {
  return geminiBreaker.isOpen()
}

function toGeminiContents(messages: LlmMessage[]): Array<Record<string, unknown>> {
  const contents: Array<Record<string, unknown>> = []

  for (const msg of messages) {
    if (msg.role === 'user') {
      contents.push({ role: 'user', parts: [{ text: msg.text }] })
    } else if (msg.role === 'assistant') {
      const parts: Array<Record<string, unknown>> = []
      if (msg.text) parts.push({ text: msg.text })
      if (msg.toolCalls?.length) {
        for (const tc of msg.toolCalls) {
          parts.push({ functionCall: { name: tc.name, args: tc.args } })
        }
      }
      if (parts.length) contents.push({ role: 'model', parts })
    } else if (msg.role === 'tool') {
      const part = {
        functionResponse: {
          name: msg.name,
          response: { content: msg.result },
        },
      }
      const prev = contents[contents.length - 1]
      if (prev && prev.role === 'user' && Array.isArray(prev.parts) && (prev.parts[0] as any)?.functionResponse) {
        ;(prev.parts as Array<Record<string, unknown>>).push(part)
      } else {
        contents.push({ role: 'user', parts: [part] })
      }
    }
  }

  return contents
}

export interface GeminiCallOptions {
  systemPrompt: string
  messages: LlmMessage[]
  tools: ToolDeclaration[]
  apiKey?: string
  model?: string
  timeoutMs?: number
  fetchImpl?: FetchLike
}

export async function callGemini(options: GeminiCallOptions): Promise<LlmTurnResult> {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured')
  }
  if (geminiBreaker.isOpen()) {
    throw new Error('Gemini circuit breaker is open')
  }

  const model = options.model ?? process.env.GEMINI_CHAT_MODEL ?? 'gemini-3.5-flash'
  const timeoutMs = options.timeoutMs ?? (Number(process.env.AI_CHAT_TIMEOUT_MS) || 12_000)
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`

  const body = {
    systemInstruction: {
      parts: [{ text: options.systemPrompt }],
    },
    contents: toGeminiContents(options.messages),
    tools: options.tools.length
      ? [
          {
            functionDeclarations: options.tools.map((t) => ({
              name: t.name,
              description: t.description,
              parameters: t.parameters,
            })),
          },
        ]
      : undefined,
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 600,
    },
  }

  try {
    const res = await fetchWithTimeoutAndRetry(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(body),
      },
      { timeoutMs, fetchImpl: options.fetchImpl }
    )

    if (!res.ok) {
      geminiBreaker.recordFailure()
      throw new Error(`Gemini HTTP ${res.status}`)
    }

    const data = (await res.json()) as any
    const parts = data?.candidates?.[0]?.content?.parts
    if (!Array.isArray(parts)) {
      geminiBreaker.recordFailure()
      throw new Error('Gemini returned no content parts')
    }

    const textParts: string[] = []
    const toolCalls: ToolCall[] = []

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (typeof part?.text === 'string' && part.text.trim()) {
        textParts.push(part.text)
      } else if (part?.functionCall?.name) {
        toolCalls.push({
          id: `gemini-tc-${Date.now()}-${i}`,
          name: String(part.functionCall.name),
          args:
            part.functionCall.args && typeof part.functionCall.args === 'object'
              ? (part.functionCall.args as Record<string, unknown>)
              : {},
        })
      }
    }

    const text = textParts.join('\n').trim() || undefined
    if (!text && toolCalls.length === 0) {
      geminiBreaker.recordFailure()
      throw new Error('Gemini returned empty response')
    }

    geminiBreaker.recordSuccess()
    return {
      text,
      toolCalls,
      usage: data?.usageMetadata
        ? {
            inputTokens: Number(data.usageMetadata.promptTokenCount) || undefined,
            outputTokens: Number(data.usageMetadata.candidatesTokenCount) || undefined,
          }
        : undefined,
    }
  } catch (err) {
    if (!(err instanceof Error && err.message.startsWith('Gemini HTTP')) && !(err instanceof Error && err.message.startsWith('Gemini returned'))) {
      geminiBreaker.recordFailure()
    }
    throw err
  }
}

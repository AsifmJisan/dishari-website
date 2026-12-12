import type { FetchLike, LlmMessage, LlmTurnResult, ToolCall, ToolDeclaration } from '../types.js'
import { CircuitBreaker, fetchWithTimeoutAndRetry } from './circuitBreaker.js'

const groqBreaker = new CircuitBreaker(3, 60_000)

export function resetGroqBreaker(): void {
  groqBreaker.reset()
}

export function isGroqBreakerOpen(): boolean {
  return groqBreaker.isOpen()
}

function toGroqMessages(systemPrompt: string, messages: LlmMessage[]): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = [{ role: 'system', content: systemPrompt }]

  for (const msg of messages) {
    if (msg.role === 'user') {
      out.push({ role: 'user', content: msg.text })
    } else if (msg.role === 'assistant') {
      const assistantMsg: Record<string, unknown> = {
        role: 'assistant',
        content: msg.text ?? null,
      }
      if (msg.toolCalls?.length) {
        assistantMsg.tool_calls = msg.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: {
            name: tc.name,
            arguments: JSON.stringify(tc.args ?? {}),
          },
        }))
      }
      out.push(assistantMsg)
    } else if (msg.role === 'tool') {
      out.push({
        role: 'tool',
        tool_call_id: msg.toolCallId,
        name: msg.name,
        content: JSON.stringify(msg.result ?? {}),
      })
    }
  }

  return out
}

export interface GroqCallOptions {
  systemPrompt: string
  messages: LlmMessage[]
  tools: ToolDeclaration[]
  apiKey?: string
  model?: string
  timeoutMs?: number
  fetchImpl?: FetchLike
}

export async function callGroq(options: GroqCallOptions): Promise<LlmTurnResult> {
  const apiKey = options.apiKey ?? process.env.GROQ_API_KEY
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured')
  }
  if (groqBreaker.isOpen()) {
    throw new Error('Groq circuit breaker is open')
  }

  const model = options.model ?? process.env.GROQ_CHAT_MODEL ?? 'llama-3.3-70b-versatile'
  const timeoutMs = options.timeoutMs ?? (Number(process.env.AI_CHAT_TIMEOUT_MS) || 12_000)
  const url = 'https://api.groq.com/openai/v1/chat/completions'

  const body = {
    model,
    messages: toGroqMessages(options.systemPrompt, options.messages),
    tools: options.tools.length
      ? options.tools.map((t) => ({
          type: 'function',
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          },
        }))
      : undefined,
    tool_choice: options.tools.length ? 'auto' : undefined,
    temperature: 0.3,
    max_tokens: 600,
  }

  try {
    const res = await fetchWithTimeoutAndRetry(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      },
      { timeoutMs, fetchImpl: options.fetchImpl }
    )

    if (!res.ok) {
      groqBreaker.recordFailure()
      throw new Error(`Groq HTTP ${res.status}`)
    }

    const data = (await res.json()) as any
    const choice = data?.choices?.[0]?.message
    if (!choice) {
      groqBreaker.recordFailure()
      throw new Error('Groq returned no choice message')
    }

    const text = typeof choice.content === 'string' && choice.content.trim() ? choice.content.trim() : undefined
    const toolCalls: ToolCall[] = []

    if (Array.isArray(choice.tool_calls)) {
      for (let i = 0; i < choice.tool_calls.length; i++) {
        const tc = choice.tool_calls[i]
        const fnName = tc?.function?.name
        if (!fnName) continue
        let parsedArgs: Record<string, unknown> = {}
        try {
          parsedArgs =
            typeof tc.function.arguments === 'string'
              ? JSON.parse(tc.function.arguments)
              : (tc.function.arguments ?? {})
        } catch {
          parsedArgs = {}
        }
        toolCalls.push({
          id: String(tc.id || `groq-tc-${Date.now()}-${i}`),
          name: String(fnName),
          args: parsedArgs && typeof parsedArgs === 'object' ? parsedArgs : {},
        })
      }
    }

    if (!text && toolCalls.length === 0) {
      groqBreaker.recordFailure()
      throw new Error('Groq returned empty response')
    }

    groqBreaker.recordSuccess()
    return {
      text,
      toolCalls,
      usage: data?.usage
        ? {
            inputTokens: Number(data.usage.prompt_tokens) || undefined,
            outputTokens: Number(data.usage.completion_tokens) || undefined,
          }
        : undefined,
    }
  } catch (err) {
    if (!(err instanceof Error && err.message.startsWith('Groq HTTP')) && !(err instanceof Error && err.message.startsWith('Groq returned'))) {
      groqBreaker.recordFailure()
    }
    throw err
  }
}

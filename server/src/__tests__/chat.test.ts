import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { callGemini, isGeminiBreakerOpen, resetGeminiBreaker } from '../chat/llm/gemini.js'
import { resetGroqBreaker } from '../chat/llm/groq.js'
import { executeChatTool } from '../chat/tools.js'
import { handleJonobondhuChat, trimChatHistory } from '../chat/handler.js'
import { checkChatRateLimit, resetRateLimiter } from '../chat/rateLimit.js'

function mockResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('Jonobondhu chat Milestone 1 (server)', () => {
  beforeEach(() => {
    resetGeminiBreaker()
    resetGroqBreaker()
    resetRateLimiter()
    process.env.AI_CHAT_ENABLED = 'true'
    process.env.GEMINI_API_KEY = 'test-gemini-key'
    process.env.GROQ_API_KEY = 'test-groq-key'
  })

  it('calls Gemini with x-goog-api-key header (never in URL) and handles tool calls', async () => {
    let callCount = 0
    const mockFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      callCount += 1
      const urlStr = String(url)
      assert.equal(urlStr.includes('test-gemini-key'), false, 'API key must never appear in URL')
      const headers = init?.headers as Record<string, string>
      assert.equal(headers['x-goog-api-key'], 'test-gemini-key')

      if (callCount === 1) {
        return mockResponse(200, {
          candidates: [
            {
              content: {
                parts: [
                  { functionCall: { name: 'get_service_details', args: { slug: 'passport' } } },
                  { functionCall: { name: 'suggest_navigation', args: { key: 'passport' } } },
                ],
              },
            },
          ],
          usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 25 },
        })
      }

      return mockResponse(200, {
        candidates: [
          {
            content: {
              parts: [{ text: 'ই-পাসপোর্টের সাধারণ ফি ৪,০২৫ টাকা।' }],
            },
          },
        ],
        usageMetadata: { promptTokenCount: 180, candidatesTokenCount: 18 },
      })
    }) as typeof fetch

    const mockQuery = async (sql: string) => {
      if (sql.includes('FROM services')) {
        return {
          rows: [
            {
              slug: 'passport',
              name_bn: 'ই-পাসপোর্ট আবেদন',
              name_en: 'e-Passport Application',
              category: 'passport',
              fee: '৪,০২৫ টাকা (৪৮ পৃষ্ঠা, ৫ বছর)',
              fee_note_bn: '১৫% ভ্যাটসহ',
              processing_time_bn: '১৫-২১ কর্মদিবস',
              official_url: 'https://www.epassport.gov.bd',
              apply_location_bn: 'অনলাইন',
              required_docs: ['জাতীয় পরিচয়পত্র'],
              steps: ['অনলাইনে আবেদন'],
              created_at: new Date('2026-10-01T00:00:00Z'),
            },
          ],
        }
      }
      return { rows: [] }
    }

    const res = await handleJonobondhuChat(
      { message: 'পাসপোর্টের ফি কত?', lang: 'bn', userId: null },
      { fetchImpl: mockFetch, queryFn: mockQuery, systemPromptOverride: 'Test prompt' }
    )

    assert.equal(callCount, 2)
    assert.equal(res.source, 'ai')
    assert.equal(res.provider, 'gemini')
    assert.match(res.reply, /৪,০২৫/)
    assert.equal(res.navCard?.url, '/services/passport')
  })

  it('retries once on 429 and succeeds', async () => {
    let attempts = 0
    const mockFetch = (async () => {
      attempts += 1
      if (attempts === 1) {
        return mockResponse(429, { error: { message: 'rate limited' } })
      }
      return mockResponse(200, {
        candidates: [{ content: { parts: [{ text: 'স্বাগতম!' }] } }],
      })
    }) as typeof fetch

    const res = await callGemini({
      systemPrompt: 'sys',
      messages: [{ role: 'user', text: 'hi' }],
      tools: [],
      apiKey: 'test-gemini-key',
      fetchImpl: mockFetch,
    })

    assert.equal(attempts, 2)
    assert.equal(res.text, 'স্বাগতম!')
  })

  it('aborts Gemini on timeout', async () => {
    const mockFetch = ((_url: string | URL | Request, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted')
          err.name = 'AbortError'
          reject(err)
        })
      })
    }) as typeof fetch

    await assert.rejects(
      () =>
        callGemini({
          systemPrompt: 'sys',
          messages: [{ role: 'user', text: 'hello' }],
          tools: [],
          apiKey: 'test-gemini-key',
          timeoutMs: 30,
          fetchImpl: mockFetch,
        }),
      /Aborted|timed out/i
    )
  })

  it('opens Gemini circuit breaker after 3 consecutive failures and skips subsequent calls', async () => {
    let calls = 0
    const failFetch = (async () => {
      calls += 1
      return mockResponse(500, { error: 'server error' })
    }) as typeof fetch

    for (let i = 0; i < 3; i++) {
      await assert.rejects(() =>
        callGemini({
          systemPrompt: 'sys',
          messages: [{ role: 'user', text: 'hi' }],
          tools: [],
          apiKey: 'test-gemini-key',
          fetchImpl: failFetch,
        })
      )
    }

    assert.equal(isGeminiBreakerOpen(), true)
    assert.equal(calls, 3)

    await assert.rejects(
      () =>
        callGemini({
          systemPrompt: 'sys',
          messages: [{ role: 'user', text: 'hi' }],
          tools: [],
          apiKey: 'test-gemini-key',
          fetchImpl: failFetch,
        }),
      /circuit breaker is open/i
    )
    assert.equal(calls, 3)
  })

  it('falls back to Groq when Gemini fails, and to non-AI fallback when both fail', async () => {
    const groqOnlyFetch = (async (url: string | URL | Request) => {
      const u = String(url)
      if (u.includes('generativelanguage.googleapis.com')) {
        return mockResponse(500, { error: 'gemini down' })
      }
      return mockResponse(200, {
        choices: [{ message: { content: 'Groq থেকে উত্তর: পাসপোর্ট সেবা।' } }],
        usage: { prompt_tokens: 50, completion_tokens: 15 },
      })
    }) as typeof fetch

    const resGroq = await handleJonobondhuChat(
      { message: 'পাসপোর্ট সম্পর্কে বলো', lang: 'bn', userId: null },
      { fetchImpl: groqOnlyFetch, systemPromptOverride: 'Test prompt' }
    )
    assert.equal(resGroq.source, 'ai')
    assert.equal(resGroq.provider, 'groq')
    assert.match(resGroq.reply, /Groq/)

    const bothFailFetch = (async () => mockResponse(500, { error: 'down' })) as typeof fetch
    const resFallback = await handleJonobondhuChat(
      { message: 'পাসপোর্টের ফি কত?', lang: 'bn', userId: null },
      { fetchImpl: bothFailFetch, systemPromptOverride: 'Test prompt' }
    )
    assert.equal(resFallback.source, 'fallback')
    assert.equal(resFallback.provider, 'fallback')
    assert.match(resFallback.reply, /৪,০২৫/)
  })

  it('returns fallback immediately when AI_CHAT_ENABLED=false', async () => {
    process.env.AI_CHAT_ENABLED = 'false'
    let fetched = false
    const mockFetch = (async () => {
      fetched = true
      return mockResponse(200, {})
    }) as typeof fetch

    const res = await handleJonobondhuChat(
      { message: 'এনআইডি সংশোধন', lang: 'bn', userId: null },
      { fetchImpl: mockFetch, systemPromptOverride: 'Test prompt' }
    )
    assert.equal(fetched, false)
    assert.equal(res.source, 'fallback')
    assert.equal(res.navCard?.url, '/services/nid-correction')
  })

  it('rejects invalid tool arguments and disallowed navigation URLs', async () => {
    const navCards: any[] = []
    const actions: any[] = []
    const ctx = {
      userId: null,
      lang: 'bn' as const,
      onNavCard: (c: any) => navCards.push(c),
      onAction: (a: any) => actions.push(a),
    }

    const badSearch = (await executeChatTool('search_services', { query: '' }, ctx)) as any
    assert.ok(badSearch.error)

    const badSlug = (await executeChatTool('get_service_details', { slug: '../etc/passwd' }, ctx)) as any
    assert.ok(badSlug.error)

    const badNav = (await executeChatTool('suggest_navigation', { key: 'https://evil.com' }, ctx)) as any
    assert.equal(badNav.ok, false)
    assert.equal(navCards.length, 0)

    const badAction = (await executeChatTool('offer_action', { type: 'delete_all' }, ctx)) as any
    assert.equal(badAction.ok, false)
    assert.equal(actions.length, 0)
  })

  it('returns requiresLogin=true for logged-out get_my_overview and strips PII when logged in', async () => {
    const loggedOut = (await executeChatTool(
      'get_my_overview',
      {},
      { userId: null, lang: 'bn', onNavCard: () => {}, onAction: () => {} }
    )) as any
    assert.equal(loggedOut.requiresLogin, true)

    const loggedIn = (await executeChatTool(
      'get_my_overview',
      {},
      {
        userId: 1,
        lang: 'bn',
        now: new Date('2026-12-12T06:00:00Z'),
        queryFn: async (sql: string) => {
          if (sql.includes('FROM documents')) {
            return { rows: [{ doc_type: 'nid_front' }, { doc_type: 'birth_certificate' }] }
          }
          return {
            rows: [
              {
                docket_id: 'DCK-1',
                service_slug: 'birth-registration',
                service_name_bn: 'জন্ম নিবন্ধন',
                service_name_en: 'Birth Registration',
                status: 'waiting_user',
                checkpoint: 'captcha',
                tracking_number: null,
              },
            ],
          }
        },
        onNavCard: () => {},
        onAction: () => {},
      }
    )) as any

    assert.equal(loggedIn.requiresLogin, false)
    assert.deepEqual(loggedIn.documentTypes, ['nid_front', 'birth_certificate'])
    assert.equal(loggedIn.activeTasks[0].checkpoint, 'captcha')
    const taxDeadline = loggedIn.deadlines.find((d: any) => d.id === 'tax-return')
    assert.equal(taxDeadline.status, 'মেয়াদ শেষ')
  })

  it('trims history to last 10 messages and ~3000 tokens (~12000 chars)', () => {
    const longHistory = Array.from({ length: 15 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      text: `msg-${i}-${'x'.repeat(1800)}`,
    }))
    const trimmed = trimChatHistory(longHistory)
    assert.ok(trimmed.length <= 10)
    const totalChars = trimmed.reduce((sum, m) => sum + m.text.length, 0)
    assert.ok(totalChars <= 12_000)
    assert.ok(trimmed[trimmed.length - 1].text.startsWith('msg-14-'))
  })

  it('enforces per-minute rate limit', () => {
    const now = Date.now()
    for (let i = 0; i < 15; i++) {
      assert.equal(checkChatRateLimit('user:99', now, 15, 200).allowed, true)
    }
    const blocked = checkChatRateLimit('user:99', now, 15, 200)
    assert.equal(blocked.allowed, false)
    assert.ok((blocked.retryAfterSec ?? 0) >= 1)
  })
})

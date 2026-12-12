import type { FetchLike } from '../types.js'

export class CircuitBreaker {
  private failures = 0
  private openedUntil = 0

  constructor(
    private readonly threshold = 3,
    private readonly cooldownMs = 60_000
  ) {}

  isOpen(now = Date.now()): boolean {
    if (this.openedUntil === 0) return false
    if (now >= this.openedUntil) {
      this.reset()
      return false
    }
    return true
  }

  recordSuccess(): void {
    this.failures = 0
    this.openedUntil = 0
  }

  recordFailure(now = Date.now()): void {
    this.failures += 1
    if (this.failures >= this.threshold) {
      this.openedUntil = now + this.cooldownMs
    }
  }

  reset(): void {
    this.failures = 0
    this.openedUntil = 0
  }
}

export async function fetchWithTimeoutAndRetry(
  url: string,
  init: RequestInit,
  options: { timeoutMs: number; fetchImpl?: FetchLike }
): Promise<Response> {
  const fetchFn = options.fetchImpl ?? fetch
  const maxAttempts = 2
  let lastError: unknown = null

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('LLM request timed out')), options.timeoutMs)

    try {
      const res = await fetchFn(url, { ...init, signal: controller.signal })
      clearTimeout(timer)

      if ((res.status === 429 || res.status === 503) && attempt === 0) {
        await new Promise((r) => setTimeout(r, 300))
        continue
      }
      return res
    } catch (err) {
      clearTimeout(timer)
      lastError = err
      if (attempt === 0 && (err as any)?.name !== 'AbortError') {
        // Only retry HTTP 429/503, not network/abort errors
        throw err
      }
      throw err
    }
  }

  throw lastError instanceof Error ? lastError : new Error('LLM request failed')
}

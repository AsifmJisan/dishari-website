interface Bucket {
  minuteCount: number
  minuteResetAt: number
  dayCount: number
  dayResetAt: number
}

const buckets = new Map<string, Bucket>()

export function resetRateLimiter(): void {
  buckets.clear()
}

export function checkChatRateLimit(
  key: string,
  now = Date.now(),
  perMinuteLimit = Number(process.env.AI_CHAT_RATE_PER_MIN) || 15,
  perDayLimit = 200
): { allowed: boolean; retryAfterSec?: number } {
  let b = buckets.get(key)
  if (!b) {
    b = {
      minuteCount: 0,
      minuteResetAt: now + 60_000,
      dayCount: 0,
      dayResetAt: now + 86_400_000,
    }
    buckets.set(key, b)
  }

  if (now >= b.minuteResetAt) {
    b.minuteCount = 0
    b.minuteResetAt = now + 60_000
  }
  if (now >= b.dayResetAt) {
    b.dayCount = 0
    b.dayResetAt = now + 86_400_000
  }

  if (b.minuteCount >= perMinuteLimit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((b.minuteResetAt - now) / 1000)),
    }
  }
  if (b.dayCount >= perDayLimit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((b.dayResetAt - now) / 1000)),
    }
  }

  b.minuteCount += 1
  b.dayCount += 1
  return { allowed: true }
}

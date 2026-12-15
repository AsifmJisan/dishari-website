import type { Request, Response, NextFunction, RequestHandler } from 'express'
import crypto from 'crypto'
import { CSRF_COOKIE_NAME, SESSION_COOKIE_NAME } from '../auth/sessions.js'

declare global {
  namespace Express {
    interface Request {
      requestId?: string
    }
  }
}

export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers['x-request-id']
  const reqId =
    typeof incoming === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)
      ? incoming
      : crypto.randomUUID()
  req.requestId = reqId
  res.setHeader('X-Request-Id', reqId)
  next()
}

export function structuredLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now()
  res.on('finish', () => {
    const durationMs = Date.now() - start
    // Never log request bodies, cookies, headers, query params with secrets, or PII
    const logEntry = {
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      requestId: req.requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      durationMs,
      timestamp: new Date().toISOString(),
    }
    if (process.env.NODE_ENV !== 'test') {
      console.log(JSON.stringify(logEntry))
    }
  })
  next()
}

interface RateBucket {
  timestamps: number[]
  lastSeen: number
}

export interface RateLimiterOptions {
  name: string
  windowMs: number
  max: number
  maxKeys?: number
  keyGenerator?: (req: Request) => string
}

export function createRateLimiter(options: RateLimiterOptions): {
  middleware: RequestHandler
  reset: () => void
} {
  const buckets = new Map<string, RateBucket>()
  const maxKeys = options.maxKeys ?? 10_000

  function prune(now: number) {
    if (buckets.size < maxKeys) return
    const cutoff = now - options.windowMs
    for (const [key, bucket] of buckets) {
      if (bucket.lastSeen < cutoff) {
        buckets.delete(key)
      }
    }
    // If still above cap, evict oldest entries
    while (buckets.size >= maxKeys) {
      const oldestKey = buckets.keys().next().value
      if (oldestKey === undefined) break
      buckets.delete(oldestKey)
    }
  }

  const middleware: RequestHandler = (req, res, next) => {
    const now = Date.now()
    prune(now)

    const key = options.keyGenerator
      ? options.keyGenerator(req)
      : req.ip || req.socket?.remoteAddress || 'unknown'

    const cutoff = now - options.windowMs
    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = { timestamps: [], lastSeen: now }
      buckets.set(key, bucket)
    }

    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff)
    bucket.lastSeen = now

    if (bucket.timestamps.length >= options.max) {
      const oldest = bucket.timestamps[0] ?? now
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000))
      res.setHeader('Retry-After', String(retryAfterSec))
      res.status(429).json({
        error: 'Too many requests. Please try again later.',
        code: 'RATE_LIMITED',
        retryAfterSec,
      })
      return
    }

    bucket.timestamps.push(now)
    next()
  }

  return {
    middleware,
    reset: () => buckets.clear(),
  }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 * Requires `X-CSRF-Token` header to match the `dishari_csrf` cookie (constant-time).
 * Skips requests that do not carry a session cookie (e.g. initial login/register or Bearer-scoped extension events).
 */
export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next()
    return
  }

  const authHeader = req.headers.authorization
  if (typeof authHeader === 'string' && /^Bearer\s+.+/i.test(authHeader)) {
    next()
    return
  }

  if (req.path === '/api/auth/login' || req.path === '/api/auth/register') {
    next()
    return
  }

  const sessionCookie = req.cookies?.[SESSION_COOKIE_NAME]
  if (!sessionCookie) {
    next()
    return
  }

  const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME]
  const csrfHeader = req.headers['x-csrf-token']
  if (
    typeof csrfCookie !== 'string' ||
    typeof csrfHeader !== 'string' ||
    csrfCookie.length === 0 ||
    csrfHeader.length === 0
  ) {
    res.status(403).json({ error: 'Invalid or missing CSRF token', code: 'CSRF_INVALID' })
    return
  }

  const a = Buffer.from(csrfCookie, 'utf8')
  const b = Buffer.from(csrfHeader, 'utf8')
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.status(403).json({ error: 'Invalid or missing CSRF token', code: 'CSRF_INVALID' })
    return
  }

  next()
}

export function safeErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (res.headersSent) return

  const message = err instanceof Error ? err.message : 'Internal server error'
  if (message === 'Origin not allowed by CORS') {
    res.status(403).json({ error: 'Origin not allowed', requestId: req.requestId })
    return
  }

  const status =
    typeof (err as { status?: unknown })?.status === 'number'
      ? (err as { status: number }).status
      : 500

  if (status >= 400 && status < 500) {
    res.status(status).json({ error: 'Invalid request payload', requestId: req.requestId })
    return
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(
      JSON.stringify({
        level: 'error',
        requestId: req.requestId,
        path: req.path,
        error: message,
        timestamp: new Date().toISOString(),
      })
    )
  }

  res.status(500).json({ error: 'Internal server error', requestId: req.requestId })
}

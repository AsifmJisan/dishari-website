import crypto from 'crypto'
import type { Request, Response, NextFunction, RequestHandler } from 'express'
import type { DbQueryable } from './migration.js'

export const SESSION_COOKIE_NAME = 'dishari_session'
export const CSRF_COOKIE_NAME = 'dishari_csrf'
export const DEFAULT_SESSION_TTL_SECONDS = 7 * 24 * 60 * 60 // 7 days
export const ADMIN_SESSION_TTL_SECONDS = 2 * 60 * 60 // 2 hours

export type UserRole = 'citizen' | 'admin'

export interface AuthenticatedUser {
  id: number
  full_name: string
  phone: string
  email: string | null
  citizen_id: string
  role: UserRole
}

export interface AuthContext {
  sessionId: number
  userId: number
  role: UserRole
  csrfToken: string
  expiresAt: string
  user: AuthenticatedUser
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext
    }
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex')
}

export async function createSession(
  db: DbQueryable,
  params: {
    userId: number
    role?: UserRole
    ttlSeconds?: number
    ipAddress?: string | null
    userAgent?: string | null
  }
): Promise<{ rawToken: string; csrfToken: string; expiresAt: string }> {
  const rawToken = crypto.randomBytes(32).toString('base64url')
  const tokenHash = hashSessionToken(rawToken)
  const csrfToken = crypto.randomBytes(24).toString('base64url')
  const role: UserRole = params.role ?? 'citizen'
  const ttlSeconds = params.ttlSeconds ?? DEFAULT_SESSION_TTL_SECONDS
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString()

  await db.query(
    `INSERT INTO sessions (user_id, role, token_hash, csrf_token, expires_at, ip_address, user_agent)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      params.userId,
      role,
      tokenHash,
      csrfToken,
      expiresAt,
      params.ipAddress ? params.ipAddress.slice(0, 64) : null,
      params.userAgent ? params.userAgent.slice(0, 255) : null,
    ]
  )

  return { rawToken, csrfToken, expiresAt }
}

export async function verifySession(
  db: DbQueryable,
  rawToken: string
): Promise<AuthContext | null> {
  if (!rawToken || rawToken.length < 16) return null
  const tokenHash = hashSessionToken(rawToken)

  const res = await db.query(
    `SELECT s.id AS session_id,
            s.user_id,
            s.role AS session_role,
            s.csrf_token,
            s.expires_at,
            s.revoked_at,
            u.full_name,
            u.phone,
            u.email,
            u.citizen_id,
            u.role AS user_role
     FROM sessions s
     LEFT JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1`,
    [tokenHash]
  )

  if (res.rows.length === 0) return null
  const row = res.rows[0]
  if (row.revoked_at) return null
  if (!row.expires_at || new Date(row.expires_at).getTime() <= Date.now()) {
    return null
  }

  const effectiveRole: UserRole = row.session_role === 'admin' || row.user_role === 'admin' ? 'admin' : 'citizen'

  return {
    sessionId: Number(row.session_id),
    userId: Number(row.user_id),
    role: effectiveRole,
    csrfToken: String(row.csrf_token),
    expiresAt: new Date(row.expires_at).toISOString(),
    user: {
      id: Number(row.user_id),
      full_name: row.full_name ?? (effectiveRole === 'admin' ? 'Administrator' : 'Citizen'),
      phone: row.phone ?? '',
      email: row.email ?? null,
      citizen_id: row.citizen_id ?? (effectiveRole === 'admin' ? 'ADMIN' : ''),
      role: effectiveRole,
    },
  }
}

export async function revokeSession(db: DbQueryable, rawToken: string): Promise<boolean> {
  if (!rawToken) return false
  const tokenHash = hashSessionToken(rawToken)
  const res = await db.query(
    `UPDATE sessions
     SET revoked_at = CURRENT_TIMESTAMP
     WHERE token_hash = $1 AND revoked_at IS NULL`,
    [tokenHash]
  )
  return (res.rowCount ?? 0) > 0
}

export async function revokeAllUserSessions(db: DbQueryable, userId: number): Promise<void> {
  await db.query(
    `UPDATE sessions
     SET revoked_at = CURRENT_TIMESTAMP
     WHERE user_id = $1 AND revoked_at IS NULL`,
    [userId]
  )
}

export function setSessionCookies(
  res: Response,
  rawToken: string,
  csrfToken: string,
  ttlSeconds: number = DEFAULT_SESSION_TTL_SECONDS
): void {
  const isProd = process.env.NODE_ENV === 'production'
  const maxAgeMs = ttlSeconds * 1000

  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  })

  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: maxAgeMs,
  })
}

export function clearSessionCookies(res: Response): void {
  const isProd = process.env.NODE_ENV === 'production'
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  })
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  })
}

export function createSessionMiddleware(db: DbQueryable): {
  attachSession: RequestHandler
  requireAuth: RequestHandler
  requireAdmin: RequestHandler
} {
  const attachSession: RequestHandler = async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const rawToken = req.cookies?.[SESSION_COOKIE_NAME]
      if (typeof rawToken === 'string' && rawToken.length > 0) {
        const ctx = await verifySession(db, rawToken)
        if (ctx) {
          req.auth = ctx
        }
      }
      next()
    } catch (err) {
      next(err)
    }
  }

  const requireAuth: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required', code: 'UNAUTHENTICATED' })
      return
    }
    next()
  }

  const requireAdmin: RequestHandler = (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({ error: 'Admin authentication required', code: 'UNAUTHENTICATED' })
      return
    }
    if (req.auth.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: admin role required', code: 'FORBIDDEN' })
      return
    }
    next()
  }

  return { attachSession, requireAuth, requireAdmin }
}

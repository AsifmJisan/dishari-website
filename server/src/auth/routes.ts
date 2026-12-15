import express from 'express'
import crypto from 'crypto'
import { z } from 'zod'
import type { DbQueryable } from './migration.js'
import {
  generateResetToken,
  hashPassword,
  hashResetToken,
  isPasswordHash,
  validatePasswordStrength,
  verifyPassword,
  verifyPasswordConstantTimeMiss,
} from './password.js'
import {
  ADMIN_SESSION_TTL_SECONDS,
  DEFAULT_SESSION_TTL_SECONDS,
  EXTENSION_TOKEN_TTL_SECONDS,
  SESSION_COOKIE_NAME,
  clearSessionCookies,
  createExtensionToken,
  createSession,
  createSessionMiddleware,
  extractBearerToken,
  revokeAllUserSessions,
  revokeExtensionToken,
  revokeSession,
  setSessionCookies,
  verifySession,
} from './sessions.js'
import { createRateLimiter } from '../middleware/security.js'
import { recordAuditEvent } from '../audit/auditLog.js'

const RESET_TOKEN_TTL_SECONDS = 15 * 60

const PHONE_REGEX = /^(?:\+?8801|01)[3-9]\d{8}$|^\+[1-9]\d{7,14}$/

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z
    .string()
    .trim()
    .regex(PHONE_REGEX, 'Invalid phone number format'),
  email: z
    .string()
    .trim()
    .email('Invalid email format')
    .max(255)
    .optional()
    .or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters').max(72),
})

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Identifier is required').max(255),
  password: z.string().min(1, 'Password is required').max(72),
})

const resetRequestSchema = z.object({
  identifier: z.string().trim().min(3, 'Identifier is required').max(255),
})

const resetConfirmSchema = z.object({
  token: z.string().trim().min(16, 'Reset token is required').max(256),
  newPassword: z.string().min(6, 'Password must be at least 6 characters').max(72),
})

const adminLoginSchema = z.object({
  adminKey: z.string().min(1, 'Admin key is required').max(256),
})

export async function createPasswordResetToken(
  db: DbQueryable,
  userId: number,
  ttlSeconds: number = RESET_TOKEN_TTL_SECONDS
): Promise<{ token: string; expiresAt: string }> {
  const { token, tokenHash } = generateResetToken()
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString()

  await db.query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [userId, tokenHash, expiresAt]
  )

  return { token, expiresAt }
}

export interface AuthRouterOptions {
  loginRateLimitMax?: number
  loginRateLimitWindowMs?: number
  getAdminKey?: () => string | undefined
}

export function createAuthRouter(
  db: DbQueryable,
  options: AuthRouterOptions = {}
): express.Router {
  const router = express.Router()
  const { attachSession, requireAuth } = createSessionMiddleware(db)

  const loginLimiter = createRateLimiter({
    name: 'auth-login',
    windowMs: options.loginRateLimitWindowMs ?? 15 * 60 * 1000,
    max: options.loginRateLimitMax ?? 20,
  })

  const registerLimiter = createRateLimiter({
    name: 'auth-register',
    windowMs: 15 * 60 * 1000,
    max: 15,
  })

  const resetLimiter = createRateLimiter({
    name: 'auth-reset',
    windowMs: 15 * 60 * 1000,
    max: 10,
  })

  // Authentication: Register
  router.post('/register', registerLimiter.middleware, async (req, res) => {
    try {
      const parsed = registerSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid registration input',
        })
      }

      const { fullName, phone, email, password } = parsed.data
      const passwordCheck = validatePasswordStrength(password)
      if (passwordCheck.valid === false) {
        return res.status(400).json({ error: passwordCheck.error })
      }

      const normalizedPhone = phone.trim()
      const normalizedEmail = email && email.trim() ? email.trim().toLowerCase() : null

      const existing = await db.query(
        'SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND LOWER(email) = $2)',
        [normalizedPhone, normalizedEmail]
      )
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'An account with these details already exists' })
      }

      const passwordHash = await hashPassword(password)
      const citizenId = 'BD-USER-' + crypto.randomInt(100000, 999999)

      const result = await db.query(
        `INSERT INTO users (full_name, phone, email, password_hash, password_reset_required, citizen_id, role)
         VALUES ($1, $2, $3, $4, FALSE, $5, 'citizen')
         RETURNING id, full_name, phone, email, citizen_id, role, created_at`,
        [fullName, normalizedPhone, normalizedEmail, passwordHash, citizenId]
      )

      const createdUser = result.rows[0]
      const session = await createSession(db, {
        userId: Number(createdUser.id),
        role: 'citizen',
        ttlSeconds: DEFAULT_SESSION_TTL_SECONDS,
        ipAddress: req.ip,
        userAgent: req.get('user-agent') ?? null,
      })

      setSessionCookies(res, session.rawToken, session.csrfToken, DEFAULT_SESSION_TTL_SECONDS)
      await recordAuditEvent(db, {
        actorUserId: Number(createdUser.id),
        actorRole: 'citizen',
        action: 'auth.register',
        resourceType: 'user',
        resourceId: createdUser.id,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      return res.status(201).json({
        success: true,
        user: {
          id: createdUser.id,
          full_name: createdUser.full_name,
          phone: createdUser.phone,
          email: createdUser.email,
          citizen_id: createdUser.citizen_id,
          role: createdUser.role ?? 'citizen',
          created_at: createdUser.created_at,
        },
        csrfToken: session.csrfToken,
      })
    } catch (error: any) {
      if (error?.code === '23505') {
        return res.status(409).json({ error: 'An account with these details already exists' })
      }
      return res.status(500).json({ error: 'Registration failed' })
    }
  })

  // Authentication: Login
  router.post('/login', loginLimiter.middleware, async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Identifier and password are required' })
      }

      const { identifier, password } = parsed.data
      const trimmed = identifier.trim()
      const lowerTrimmed = trimmed.toLowerCase()

      const result = await db.query(
        `SELECT id, full_name, phone, email, citizen_id, role, password_hash, password_reset_required
         FROM users
         WHERE phone = $1 OR LOWER(email) = $2`,
        [trimmed, lowerTrimmed]
      )

      if (result.rows.length === 0) {
        await verifyPasswordConstantTimeMiss(password)
        return res.status(401).json({ error: 'Invalid credentials' })
      }

      const user = result.rows[0]

      if (user.password_reset_required || !user.password_hash || !isPasswordHash(user.password_hash)) {
        await verifyPasswordConstantTimeMiss(password)
        await recordAuditEvent(db, {
          actorUserId: Number(user.id),
          actorRole: user.role ?? 'citizen',
          action: 'auth.login',
          resourceType: 'session',
          outcome: 'denied',
          ipAddress: req.ip,
          requestId: req.requestId,
          metadata: { reason: 'password_reset_required' },
        })
        return res.status(403).json({
          error: 'Password reset required before signing in',
          code: 'PASSWORD_RESET_REQUIRED',
        })
      }

      const valid = await verifyPassword(password, user.password_hash)
      if (!valid) {
        await recordAuditEvent(db, {
          actorUserId: Number(user.id),
          actorRole: user.role ?? 'citizen',
          action: 'auth.login',
          resourceType: 'session',
          outcome: 'denied',
          ipAddress: req.ip,
          requestId: req.requestId,
          metadata: { reason: 'invalid_password' },
        })
        return res.status(401).json({ error: 'Invalid credentials' })
      }

      const role = user.role === 'admin' ? 'admin' : 'citizen'
      const ttl = role === 'admin' ? ADMIN_SESSION_TTL_SECONDS : DEFAULT_SESSION_TTL_SECONDS
      const session = await createSession(db, {
        userId: Number(user.id),
        role,
        ttlSeconds: ttl,
        ipAddress: req.ip,
        userAgent: req.get('user-agent') ?? null,
      })

      setSessionCookies(res, session.rawToken, session.csrfToken, ttl)
      await recordAuditEvent(db, {
        actorUserId: Number(user.id),
        actorRole: role,
        action: 'auth.login',
        resourceType: 'session',
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      const isExtensionLogin =
        (typeof req.headers.origin === 'string' && req.headers.origin.startsWith('chrome-extension://')) ||
        req.body?.client === 'extension'

      let extensionTokenPayload: { extensionToken: string; extensionTokenExpiresAt: string } | Record<string, never> = {}
      if (isExtensionLogin) {
        const issued = await createExtensionToken(db, Number(user.id), EXTENSION_TOKEN_TTL_SECONDS)
        extensionTokenPayload = {
          extensionToken: issued.rawToken,
          extensionTokenExpiresAt: issued.expiresAt,
        }
      }

      return res.json({
        success: true,
        user: {
          id: user.id,
          full_name: user.full_name,
          phone: user.phone,
          email: user.email,
          citizen_id: user.citizen_id,
          role,
        },
        csrfToken: session.csrfToken,
        ...extensionTokenPayload,
      })
    } catch {
      return res.status(500).json({ error: 'Login failed' })
    }
  })

  // Authentication: Admin Login (constant-time key verification -> short-lived HttpOnly admin session)
  router.post('/admin/login', loginLimiter.middleware, async (req, res) => {
    try {
      const configuredKey = (options.getAdminKey ? options.getAdminKey() : process.env.DOCS_ADMIN_KEY)?.trim()
      if (!configuredKey) {
        return res.status(503).json({ error: 'Admin authentication is not configured on server' })
      }

      const parsed = adminLoginSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Admin key is required' })
      }

      const providedBuf = Buffer.from(parsed.data.adminKey, 'utf8')
      const expectedBuf = Buffer.from(configuredKey, 'utf8')
      if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
        await recordAuditEvent(db, {
          actorRole: 'anonymous',
          action: 'admin.login',
          resourceType: 'session',
          outcome: 'denied',
          ipAddress: req.ip,
          requestId: req.requestId,
        })
        return res.status(401).json({ error: 'Invalid admin credentials' })
      }

      const session = await createSession(db, {
        userId: 0,
        role: 'admin',
        ttlSeconds: ADMIN_SESSION_TTL_SECONDS,
        ipAddress: req.ip,
        userAgent: req.get('user-agent') ?? null,
      })

      setSessionCookies(res, session.rawToken, session.csrfToken, ADMIN_SESSION_TTL_SECONDS)
      await recordAuditEvent(db, {
        actorUserId: 0,
        actorRole: 'admin',
        action: 'admin.login',
        resourceType: 'session',
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      return res.json({
        success: true,
        role: 'admin',
        expiresAt: session.expiresAt,
        csrfToken: session.csrfToken,
      })
    } catch {
      return res.status(500).json({ error: 'Admin login failed' })
    }
  })

  // Authentication: Current authenticated session
  router.get('/me', attachSession, requireAuth, (req, res) => {
    return res.json({
      success: true,
      user: req.auth!.user,
      role: req.auth!.role,
      expiresAt: req.auth!.expiresAt,
      csrfToken: req.auth!.csrfToken,
    })
  })

  // Authentication: Logout (revokes current session in DB and clears cookies)
  router.post('/logout', attachSession, async (req, res) => {
    try {
      const rawToken = req.cookies?.[SESSION_COOKIE_NAME]
      if (typeof rawToken === 'string' && rawToken.length > 0) {
        await revokeSession(db, rawToken)
      }
      if (req.auth) {
        await recordAuditEvent(db, {
          actorUserId: req.auth.userId,
          actorRole: req.auth.role,
          action: 'auth.logout',
          resourceType: 'session',
          resourceId: req.auth.sessionId,
          outcome: 'success',
          ipAddress: req.ip,
          requestId: req.requestId,
        })
      }
      clearSessionCookies(res)
      return res.json({ success: true })
    } catch {
      clearSessionCookies(res)
      return res.status(500).json({ error: 'Logout failed' })
    }
  })

  // Authentication: Revoke all sessions for current user
  router.post('/logout-all', attachSession, requireAuth, async (req, res) => {
    try {
      await revokeAllUserSessions(db, req.auth!.userId)
      clearSessionCookies(res)
      return res.json({ success: true })
    } catch {
      return res.status(500).json({ error: 'Failed to revoke sessions' })
    }
  })

  // Authentication: Request password reset token (never exposes token or account existence)
  router.post('/password-reset/request', resetLimiter.middleware, async (req, res) => {
    try {
      const parsed = resetRequestSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Identifier is required' })
      }

      const trimmed = parsed.data.identifier.trim()
      const userRes = await db.query(
        'SELECT id FROM users WHERE phone = $1 OR LOWER(email) = $2',
        [trimmed, trimmed.toLowerCase()]
      )

      if (userRes.rows.length > 0) {
        await createPasswordResetToken(db, Number(userRes.rows[0].id))
      }

      return res.json({
        success: true,
        message: 'If an account matches this identifier, a password reset has been initiated.',
      })
    } catch {
      return res.status(500).json({ error: 'Password reset request failed' })
    }
  })

  // Authentication: Complete password reset with atomic single-use token consumption
  router.post('/password-reset/confirm', resetLimiter.middleware, async (req, res) => {
    try {
      const parsed = resetConfirmSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid password reset request',
        })
      }

      const { token, newPassword } = parsed.data
      const passwordCheck = validatePasswordStrength(newPassword)
      if (passwordCheck.valid === false) {
        return res.status(400).json({ error: passwordCheck.error })
      }

      const tokenHash = hashResetToken(token)
      const consumed = await db.query(
        `UPDATE password_reset_tokens
         SET used_at = CURRENT_TIMESTAMP
         WHERE token_hash = $1
           AND used_at IS NULL
           AND expires_at > CURRENT_TIMESTAMP
         RETURNING id, user_id`,
        [tokenHash]
      )

      if (consumed.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid or expired password reset token' })
      }

      const userId = Number(consumed.rows[0].user_id)
      const newHash = await hashPassword(newPassword)

      await db.query(
        `UPDATE users
         SET password_hash = $1,
             password_reset_required = FALSE,
             password_migrated_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [newHash, userId]
      )

      // Revoke all existing sessions on password change
      await revokeAllUserSessions(db, userId)
      await recordAuditEvent(db, {
        actorUserId: userId,
        actorRole: 'citizen',
        action: 'auth.password_reset',
        resourceType: 'user',
        resourceId: userId,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      return res.json({ success: true })
    } catch {
      return res.status(500).json({ error: 'Password reset failed' })
    }
  })

  // Issue a short-lived, revocable extension Bearer token (requires valid cookie session + CSRF)
  router.post('/extension-token', async (req, res) => {
    try {
      const cookieToken = req.cookies?.[SESSION_COOKIE_NAME]
      if (typeof cookieToken !== 'string' || cookieToken.length === 0) {
        return res.status(401).json({ error: 'Cookie session required', code: 'UNAUTHENTICATED' })
      }
      const sessionCtx = await verifySession(db, cookieToken)
      if (!sessionCtx) {
        return res.status(401).json({ error: 'Invalid or expired session', code: 'UNAUTHENTICATED' })
      }

      const issued = await createExtensionToken(db, sessionCtx.userId, EXTENSION_TOKEN_TTL_SECONDS)
      await recordAuditEvent(db, {
        actorUserId: sessionCtx.userId,
        actorRole: sessionCtx.role,
        action: 'auth.extension_token_issued',
        resourceType: 'extension_token',
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      return res.json({
        token: issued.rawToken,
        expiresAt: issued.expiresAt,
        user: sessionCtx.user,
      })
    } catch {
      return res.status(500).json({ error: 'Failed to issue extension token' })
    }
  })

  // Revoke extension Bearer token on sign-out
  router.post('/extension-logout', async (req, res) => {
    try {
      const bearer = extractBearerToken(req)
      if (bearer) {
        await revokeExtensionToken(db, bearer)
      }
      return res.json({ success: true })
    } catch {
      return res.status(500).json({ error: 'Failed to revoke extension token' })
    }
  })

  return router
}

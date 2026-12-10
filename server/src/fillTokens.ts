import crypto from 'crypto'

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex')

export function getFillTokenSecret(): string {
  const envSecret = process.env.FILL_TOKEN_SECRET
  if (envSecret && envSecret.trim().length >= 16) {
    return envSecret.trim()
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('FILL_TOKEN_SECRET must be set in production')
  }
  return DEV_EPHEMERAL_SECRET
}

export interface ScopedTokenPayload {
  scope: 'fill_session' | 'fill_file'
  userId: number
  taskId?: string
  serviceSlug?: string
  docId?: number
  key?: string
  exp: number
}

export function signScopedToken(
  payload: Omit<ScopedTokenPayload, 'exp'>,
  ttlSeconds = 900,
  secret = getFillTokenSecret()
): { token: string; expiresAt: string } {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds
  const fullPayload: ScopedTokenPayload = { ...payload, exp }
  const dataB64 = Buffer.from(JSON.stringify(fullPayload), 'utf8').toString('base64url')
  const sigB64 = crypto.createHmac('sha256', secret).update(dataB64).digest('base64url')
  return {
    token: `${dataB64}.${sigB64}`,
    expiresAt: new Date(exp * 1000).toISOString(),
  }
}

export function verifyScopedToken(
  token: string,
  expectedScope: ScopedTokenPayload['scope'],
  secret = getFillTokenSecret()
): { valid: true; payload: ScopedTokenPayload } | { valid: false; reason: string } {
  if (!token || !token.includes('.')) {
    return { valid: false, reason: 'Malformed token' }
  }
  const [dataB64, sigB64] = token.split('.')
  if (!dataB64 || !sigB64) {
    return { valid: false, reason: 'Malformed token' }
  }

  const expectedSig = crypto.createHmac('sha256', secret).update(dataB64).digest('base64url')
  const sigBuf = Buffer.from(sigB64)
  const expectedBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return { valid: false, reason: 'Invalid token signature' }
  }

  try {
    const parsed = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf8')) as ScopedTokenPayload
    if (parsed.scope !== expectedScope) {
      return { valid: false, reason: 'Invalid token scope' }
    }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false, reason: 'Token expired' }
    }
    return { valid: true, payload: parsed }
  } catch {
    return { valid: false, reason: 'Invalid token payload' }
  }
}

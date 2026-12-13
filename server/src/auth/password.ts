import bcrypt from 'bcryptjs'
import crypto from 'crypto'

export const BCRYPT_COST = 12
export const MIN_BCRYPT_COST = 12
export const MIN_PASSWORD_LENGTH = 6
export const MAX_PASSWORD_BYTES = 72

const BCRYPT_HASH_PATTERN = /^\$2[aby]\$(\d{2})\$[./A-Za-z0-9]{53}$/
const ARGON2ID_HASH_PATTERN =
  /^\$argon2id\$v=\d+\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/

let dummyHashPromise: Promise<string> | null = null

function getDummyHash(): Promise<string> {
  if (!dummyHashPromise) {
    const randomInput = crypto.randomBytes(24).toString('base64url')
    dummyHashPromise = bcrypt.hash(randomInput, BCRYPT_COST)
  }
  return dummyHashPromise
}

export function isBcryptHash(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const match = BCRYPT_HASH_PATTERN.exec(value)
  if (!match) return false
  const cost = Number.parseInt(match[1], 10)
  return Number.isInteger(cost) && cost >= 10 && cost <= 31
}

export function isArgon2idHash(value: unknown): value is string {
  return typeof value === 'string' && ARGON2ID_HASH_PATTERN.test(value)
}

export function isPasswordHash(value: unknown): value is string {
  return isBcryptHash(value) || isArgon2idHash(value)
}

export function getBcryptCost(hash: string): number | null {
  const match = BCRYPT_HASH_PATTERN.exec(hash)
  if (!match) return null
  return Number.parseInt(match[1], 10)
}

export function validatePasswordStrength(
  password: unknown
): { valid: true } | { valid: false; error: string } {
  if (typeof password !== 'string' || password.length === 0) {
    return { valid: false, error: 'Password is required' }
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    }
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return {
      valid: false,
      error: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes`,
    }
  }
  return { valid: true }
}

export async function hashPassword(
  plaintext: string,
  cost: number = BCRYPT_COST
): Promise<string> {
  if (!Number.isInteger(cost) || cost < MIN_BCRYPT_COST || cost > 31) {
    throw new Error(`bcrypt cost factor must be an integer between ${MIN_BCRYPT_COST} and 31`)
  }
  const check = validatePasswordStrength(plaintext)
  if (check.valid === false) {
    throw new Error(check.error)
  }
  return bcrypt.hash(plaintext, cost)
}

export async function verifyPassword(
  plaintext: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (typeof plaintext !== 'string' || plaintext.length === 0) {
    return false
  }
  if (Buffer.byteLength(plaintext, 'utf8') > MAX_PASSWORD_BYTES) {
    return false
  }
  if (!isBcryptHash(storedHash)) {
    return false
  }
  return bcrypt.compare(plaintext, storedHash)
}

export async function verifyPasswordConstantTimeMiss(plaintext: string): Promise<void> {
  const dummyHash = await getDummyHash()
  const safeInput =
    typeof plaintext === 'string' && Buffer.byteLength(plaintext, 'utf8') <= MAX_PASSWORD_BYTES
      ? plaintext
      : ''
  await bcrypt.compare(safeInput, dummyHash)
}

export function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex')
}

export function generateResetToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString('base64url')
  return { token, tokenHash: hashResetToken(token) }
}

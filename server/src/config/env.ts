import crypto from 'crypto'

const MODEL_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{1,63}$/
const EXTENSION_ID_PATTERN = /^[a-p]{32}$/

const DEV_EPHEMERAL_DOC_KEY = crypto.randomBytes(32)
const DEV_EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex')

export interface ServerConfig {
  nodeEnv: string
  isProduction: boolean
  port: number
  databaseUrl: string | undefined
  publicApiUrl: string | undefined
  allowedOrigins: Set<string>
  allowedExtensionIds: Set<string>
  geminiChatModel: string
  geminiOcrModel: string
  groqChatModel: string
  docsAdminKey: string | undefined
}

export function validateModelName(name: string, envVarName: string): string {
  const trimmed = name.trim()
  if (!MODEL_ID_PATTERN.test(trimmed)) {
    throw new Error(`Invalid model identifier in ${envVarName}: "${trimmed}"`)
  }
  return trimmed
}

export function getDocumentEncryptionKey(): Buffer {
  const raw = process.env.DOCUMENT_ENCRYPTION_KEY?.trim()
  if (raw) {
    // Accept 64-char hex or base64 encoding of 32 bytes
    if (/^[0-9a-fA-F]{64}$/.test(raw)) {
      return Buffer.from(raw, 'hex')
    }
    const b64 = Buffer.from(raw, 'base64')
    if (b64.length === 32) {
      return b64
    }
    throw new Error('DOCUMENT_ENCRYPTION_KEY must be 32 bytes (64 hex chars or 44-char base64)')
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('DOCUMENT_ENCRYPTION_KEY must be set in production')
  }
  return DEV_EPHEMERAL_DOC_KEY
}

export function getSessionSecret(): string {
  const raw = process.env.SESSION_SECRET?.trim()
  if (raw && raw.length >= 32) {
    return raw
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET (min 32 chars) must be set in production')
  }
  return DEV_EPHEMERAL_SESSION_SECRET
}

export function loadAndValidateConfig(): ServerConfig {
  const nodeEnv = process.env.NODE_ENV || 'development'
  const isProduction = nodeEnv === 'production'
  const port = Number(process.env.PORT || 5000)

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${process.env.PORT}`)
  }

  const databaseUrl = process.env.DATABASE_URL?.trim() || undefined
  const publicApiUrl = process.env.PUBLIC_API_URL?.trim() || undefined
  const docsAdminKey = process.env.DOCS_ADMIN_KEY?.trim() || undefined

  if (isProduction) {
    if (!databaseUrl) {
      throw new Error('DATABASE_URL must be set in production')
    }
    if (!process.env.FILL_TOKEN_SECRET || process.env.FILL_TOKEN_SECRET.trim().length < 16) {
      throw new Error('FILL_TOKEN_SECRET (min 16 chars) must be set in production')
    }
    getSessionSecret()
    getDocumentEncryptionKey()
    if (!publicApiUrl) {
      throw new Error('PUBLIC_API_URL must be set in production')
    }
  }

  const defaultDevOrigins = isProduction
    ? []
    : ['http://localhost:3000', 'http://127.0.0.1:3000']

  const envOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  const allowedOrigins = new Set<string>([...defaultDevOrigins, ...envOrigins])

  const allowedExtensionIds = new Set<string>(
    (process.env.ALLOWED_EXTENSION_IDS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter((id) => EXTENSION_ID_PATTERN.test(id))
  )

  const geminiChatModel = validateModelName(
    process.env.GEMINI_CHAT_MODEL || 'gemini-2.5-flash',
    'GEMINI_CHAT_MODEL'
  )
  const geminiOcrModel = validateModelName(
    process.env.GEMINI_OCR_MODEL || geminiChatModel,
    'GEMINI_OCR_MODEL'
  )
  const groqChatModel = validateModelName(
    process.env.GROQ_CHAT_MODEL || 'llama-3.3-70b-versatile',
    'GROQ_CHAT_MODEL'
  )

  return {
    nodeEnv,
    isProduction,
    port,
    databaseUrl,
    publicApiUrl,
    allowedOrigins,
    allowedExtensionIds,
    geminiChatModel,
    geminiOcrModel,
    groqChatModel,
    docsAdminKey,
  }
}

export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: Set<string>,
  allowedExtensionIds: Set<string>,
  isProduction: boolean = process.env.NODE_ENV === 'production'
): boolean {
  if (!origin) return true
  if (allowedOrigins.has(origin)) return true
  if (origin.startsWith('chrome-extension://')) {
    const extId = origin.slice('chrome-extension://'.length).toLowerCase()
    if (!EXTENSION_ID_PATTERN.test(extId)) return false
    if (allowedExtensionIds.size > 0 || isProduction) {
      return allowedExtensionIds.has(extId)
    }
    return true
  }
  return false
}

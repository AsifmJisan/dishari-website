import crypto from 'crypto'
import { getDocumentEncryptionKey } from '../config/env.js'

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB

export const ALLOWED_DOCUMENT_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

export type DocumentStatus =
  | 'uploaded'
  | 'processing'
  | 'ocr_extracted'
  | 'user_confirmed'
  | 'externally_verified'
  | 'rejected'
  | 'expired'
  | 'deleted'

export interface ValidatedUpload {
  buffer: Buffer
  detectedMime: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf'
  byteSize: number
  generatedFileName: string
  sha256: string
}

const MIME_TO_EXT: Record<ValidatedUpload['detectedMime'], string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
}

export function detectMimeByMagicBytes(buf: Buffer): ValidatedUpload['detectedMime'] | null {
  if (buf.length < 12) return null

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg'
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png'
  }

  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp'
  }

  // PDF: %PDF-
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf'
  }

  return null
}

function containsUnsafePdfActiveContent(buf: Buffer): boolean {
  // Reject PDFs with embedded JS, Launch actions, or OpenAction scripts
  const sample = buf.toString('latin1')
  return /\/(JavaScript|JS|Launch|RichMedia)\b/i.test(sample)
}

export function decodeAndValidateUpload(
  fileData: string,
  maxBytes: number = MAX_UPLOAD_BYTES
): { ok: true; file: ValidatedUpload } | { ok: false; error: string } {
  if (typeof fileData !== 'string' || fileData.trim().length === 0) {
    return { ok: false, error: 'File data is empty' }
  }

  let base64Part = fileData.trim()
  const dataUriMatch = /^data:([^;]+);base64,([A-Za-z0-9+/=\s]+)$/.exec(base64Part)
  if (dataUriMatch) {
    const declaredMime = dataUriMatch[1].toLowerCase()
    if (!ALLOWED_DOCUMENT_MIMES.has(declaredMime)) {
      return {
        ok: false,
        error: `Unsupported file type "${declaredMime}". Allowed types: JPEG, PNG, WebP, PDF.`,
      }
    }
    base64Part = dataUriMatch[2].replace(/\s+/g, '')
  } else if (base64Part.startsWith('data:')) {
    return { ok: false, error: 'Malformed base64 data URI' }
  } else {
    base64Part = base64Part.replace(/\s+/g, '')
  }

  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64Part) || base64Part.length % 4 !== 0) {
    return { ok: false, error: 'Invalid base64 encoding' }
  }

  const estimatedBytes = Math.floor((base64Part.length * 3) / 4)
  if (estimatedBytes === 0) {
    return { ok: false, error: 'Uploaded file is empty' }
  }
  if (estimatedBytes > maxBytes) {
    return { ok: false, error: `File exceeds maximum size of ${Math.floor(maxBytes / (1024 * 1024))} MB` }
  }

  const buffer = Buffer.from(base64Part, 'base64')
  if (buffer.length === 0 || buffer.length > maxBytes) {
    return { ok: false, error: 'Invalid decoded file size' }
  }

  const detectedMime = detectMimeByMagicBytes(buffer)
  if (!detectedMime) {
    return {
      ok: false,
      error: 'File content does not match an allowed format (JPEG, PNG, WebP, or PDF)',
    }
  }

  if (detectedMime === 'application/pdf' && containsUnsafePdfActiveContent(buffer)) {
    return {
      ok: false,
      error: 'PDF contains disallowed active content (JavaScript/Launch actions)',
    }
  }

  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex')
  const generatedFileName = `${crypto.randomUUID()}${MIME_TO_EXT[detectedMime]}`

  return {
    ok: true,
    file: {
      buffer,
      detectedMime,
      byteSize: buffer.length,
      generatedFileName,
      sha256,
    },
  }
}

export interface EncryptedBlob {
  ciphertextBase64: string
  ivHex: string
  authTagHex: string
  algorithm: 'aes-256-gcm'
}

export function encryptDocumentBytes(
  plaintext: Buffer,
  key: Buffer = getDocumentEncryptionKey()
): EncryptedBlob {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag()
  return {
    ciphertextBase64: encrypted.toString('base64'),
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
    algorithm: 'aes-256-gcm',
  }
}

export function decryptDocumentBytes(
  blob: { ciphertextBase64: string; ivHex: string; authTagHex: string },
  key: Buffer = getDocumentEncryptionKey()
): Buffer {
  const iv = Buffer.from(blob.ivHex, 'hex')
  const authTag = Buffer.from(blob.authTagHex, 'hex')
  const ciphertext = Buffer.from(blob.ciphertextBase64, 'base64')
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
  decipher.setAuthTag(authTag)
  return Buffer.concat([decipher.update(ciphertext), decipher.final()])
}

export function packEncryptedFileData(blob: EncryptedBlob): string {
  return `enc:v1:${blob.ivHex}:${blob.authTagHex}:${blob.ciphertextBase64}`
}

export function unpackEncryptedFileData(
  stored: string,
  key: Buffer = getDocumentEncryptionKey()
): Buffer {
  if (stored.startsWith('enc:v1:')) {
    const parts = stored.split(':')
    if (parts.length !== 5) {
      throw new Error('Malformed encrypted document payload')
    }
    return decryptDocumentBytes(
      { ivHex: parts[2], authTagHex: parts[3], ciphertextBase64: parts[4] },
      key
    )
  }
  // Legacy unencrypted base64 data URI fallback for reading pre-existing rows
  const commaIdx = stored.indexOf(',')
  const b64 = commaIdx >= 0 ? stored.slice(commaIdx + 1) : stored
  return Buffer.from(b64, 'base64')
}

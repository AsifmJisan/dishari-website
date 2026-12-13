export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const SAFE_IMAGE_DATA_URI = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i

export function isSafeImageDataUri(uri: unknown): uri is string {
  return typeof uri === 'string' && SAFE_IMAGE_DATA_URI.test(uri.trim())
}

export function safeExternalUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    const parsed = new URL(url.trim())
    if (parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function safeInternalPath(path: unknown): string | null {
  if (typeof path !== 'string') return null
  const trimmed = path.trim()
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('://')) {
    return trimmed
  }
  return null
}

export function formatFeeDisplay(fee: string): string {
  const trimmed = (fee || '').trim()
  if (!trimmed) return ''
  if (/^[0-9০-৯]/.test(trimmed)) {
    return `৳${trimmed}`
  }
  return trimmed
}

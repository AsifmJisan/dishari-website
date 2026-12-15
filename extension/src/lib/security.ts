import type { FillPlan, StartFillPayload } from '../types/messages'

export const ALLOWED_WEB_ORIGINS = new Set<string>([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://dishari-website.vercel.app',
  'https://dishari.gov.bd',
  'https://www.dishari.gov.bd',
])

export const ALLOWED_API_ORIGINS = new Set<string>([
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'https://dishari-website.onrender.com',
  'https://api.dishari.gov.bd',
])

export const DEFAULT_API_BASE_URL = 'https://dishari-website.onrender.com/api'

export const ALLOWED_PORTAL_ORIGINS_BY_SERVICE: Record<string, Set<string>> = {
  'birth-registration': new Set<string>([
    'https://bdris.gov.bd',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]),
  'nid-correction': new Set<string>([
    'https://services.nidw.gov.bd',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]),
  'ssc-hsc-marksheet': new Set<string>([
    'https://www.educationboardresults.gov.bd',
    'https://educationboardresults.gov.bd',
    'http://www.educationboardresults.gov.bd',
    'http://educationboardresults.gov.bd',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]),
}

export function getOriginFromUrl(url: string | undefined): string | null {
  if (typeof url !== 'string' || !url.trim()) return null
  try {
    return new URL(url).origin
  } catch {
    return null
  }
}

export function isAllowedWebOrigin(urlOrOrigin: string | undefined): boolean {
  const origin = getOriginFromUrl(urlOrOrigin)
  return origin !== null && ALLOWED_WEB_ORIGINS.has(origin)
}

export function isAllowedPortalOrigin(
  serviceSlug: string,
  urlOrOrigin: string | undefined
): boolean {
  const origin = getOriginFromUrl(urlOrOrigin)
  if (!origin) return false
  const allowed = ALLOWED_PORTAL_ORIGINS_BY_SERVICE[serviceSlug]
  return Boolean(allowed && allowed.has(origin))
}

export function validateApiBaseUrl(rawUrl: unknown): string | null {
  if (rawUrl === undefined || rawUrl === null || rawUrl === '') {
    return DEFAULT_API_BASE_URL
  }
  if (typeof rawUrl !== 'string') return null
  try {
    const parsed = new URL(rawUrl.trim())
    const isAllowedProdHost =
      ALLOWED_API_ORIGINS.has(parsed.origin) ||
      (parsed.protocol === 'https:' && parsed.hostname.endsWith('.onrender.com'))
    if (!isAllowedProdHost) {
      return null
    }
    if (parsed.protocol !== 'https:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      return null
    }
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

export function validateFileDownloadUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null
  try {
    const parsed = new URL(rawUrl.trim())
    const isAllowedProdHost =
      ALLOWED_API_ORIGINS.has(parsed.origin) ||
      (parsed.protocol === 'https:' && parsed.hostname.endsWith('.onrender.com'))
    if (!isAllowedProdHost) {
      return null
    }
    if (!parsed.pathname.startsWith('/api/fill-files/')) {
      return null
    }
    return parsed.toString()
  } catch {
    return null
  }
}

export function validateFillPlan(raw: unknown): raw is FillPlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const plan = raw as Record<string, unknown>
  if (!plan.values || typeof plan.values !== 'object' || Array.isArray(plan.values)) {
    return false
  }
  if (plan.files !== undefined) {
    if (!Array.isArray(plan.files)) return false
    for (const f of plan.files) {
      if (!f || typeof f !== 'object') return false
      const item = f as Record<string, unknown>
      if (typeof item.key !== 'string' || !item.key.trim()) return false
      if (typeof item.url !== 'string' || !validateFileDownloadUrl(item.url)) return false
    }
  }
  return true
}

export function validateStartFillPayload(
  raw: unknown
): { ok: true; payload: StartFillPayload & { plan: FillPlan; apiBaseUrl: string } } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid start-fill payload' }
  }
  const obj = raw as Record<string, unknown>
  if (typeof obj.serviceSlug !== 'string' || !/^[a-z0-9-]+$/.test(obj.serviceSlug.trim())) {
    return { ok: false, error: 'Invalid serviceSlug' }
  }
  if (typeof obj.taskId !== 'string' || obj.taskId.trim().length < 4 || obj.taskId.length > 128) {
    return { ok: false, error: 'Invalid taskId' }
  }
  if (typeof obj.fillToken !== 'string' || obj.fillToken.trim().length < 16 || obj.fillToken.length > 2048) {
    return { ok: false, error: 'Invalid fillToken' }
  }
  const apiBaseUrl = validateApiBaseUrl(obj.apiBaseUrl)
  if (!apiBaseUrl) {
    return { ok: false, error: 'Disallowed apiBaseUrl origin' }
  }
  if (!validateFillPlan(obj.plan)) {
    return { ok: false, error: 'Missing or invalid fill plan' }
  }

  return {
    ok: true,
    payload: {
      serviceSlug: obj.serviceSlug.trim(),
      taskId: obj.taskId.trim(),
      fillToken: obj.fillToken.trim(),
      apiBaseUrl,
      plan: obj.plan,
      mode: obj.mode === 'embedded' ? 'embedded' : 'tab',
      preserveProgress: Boolean(obj.preserveProgress),
      mockHard: Boolean(obj.mockHard),
    },
  }
}

export interface SenderLike {
  id?: string
  url?: string
  origin?: string
  tab?: { id?: number; url?: string }
}

export function validateSenderForMessage(
  messageType: string,
  sender: SenderLike,
  context: {
    runtimeId: string
    extensionBaseUrl: string
    targetTabId?: number
    activeServiceSlug?: string | null
  }
): { allowed: true } | { allowed: false; reason: string } {
  if (!sender || sender.id !== context.runtimeId) {
    return { allowed: false, reason: 'Untrusted sender extension ID' }
  }

  const isExtensionUi =
    !sender.tab && typeof sender.url === 'string' && sender.url.startsWith(context.extensionBaseUrl)

  switch (messageType) {
    case 'GET_STATE':
      if (isExtensionUi) return { allowed: true }
      return { allowed: false, reason: 'GET_STATE restricted to extension UI' }

    case 'STOP_RUN':
    case 'DUMP_ACTIVE_TAB_FIELDS':
    case 'GET_AUTH_STATE':
    case 'SIGN_OUT':
    case 'CAPTURE_PAGE_SNAPSHOT':
    case 'HIGHLIGHT_REF':
    case 'ASSISTANT_CHAT':
    case 'SUBMIT_PREFLIGHT_CONFIRM':
    case 'FILL_BOARD_RESULT_FORM':
      if (isExtensionUi) return { allowed: true }
      return { allowed: false, reason: `${messageType} restricted to extension UI` }

    case 'START_FILL':
    case 'AUTH_HANDOFF':
    case 'LAUNCH_SERVICE_TAB': {
      if (!sender.tab) {
        return { allowed: false, reason: `${messageType} must originate from an allowlisted web tab` }
      }
      const senderUrl = sender.url || sender.tab.url || sender.origin
      if (!isAllowedWebOrigin(senderUrl)) {
        return { allowed: false, reason: `${messageType} origin is not allowlisted` }
      }
      return { allowed: true }
    }

    case 'GET_ACTIVE_PLAN':
    case 'RUNNER_LOG_EVENT':
    case 'RUNNER_READY': {
      if (context.targetTabId === undefined || sender.tab?.id !== context.targetTabId) {
        return { allowed: false, reason: 'Sender tab does not match active target tab' }
      }
      const senderUrl = sender.url || sender.tab?.url || sender.origin
      if (
        !context.activeServiceSlug ||
        !isAllowedPortalOrigin(context.activeServiceSlug, senderUrl)
      ) {
        return { allowed: false, reason: 'Sender portal origin is not allowlisted for active service' }
      }
      return { allowed: true }
    }

    default:
      return { allowed: false, reason: 'Unknown or disallowed message type' }
  }
}

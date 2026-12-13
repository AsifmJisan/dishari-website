import type {
  Service,
  CitizenDocument,
  CitizenApplication,
  CitizenDeadline,
  DocType,
  FillPlan,
  FillSessionInfo,
  FillSessionEventItem,
} from '@/types'
import { ALL_OFFICIAL_SERVICES } from './default-services'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export interface UserProfile {
  id?: number
  full_name: string
  phone: string
  email?: string | null
  citizen_id: string
  role?: 'citizen' | 'admin'
}

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)dishari_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

function buildHeaders(includeJson = true, includeCsrf = false): Record<string, string> {
  const headers: Record<string, string> = {}
  if (includeJson) headers['Content-Type'] = 'application/json'
  if (includeCsrf) {
    const csrf = getCsrfToken()
    if (csrf) headers['X-CSRF-Token'] = csrf
  }
  return headers
}

/**
 * Purges any legacy sensitive keys from localStorage/sessionStorage.
 * Documents, base64 files, OCR payloads, and auth tokens must never be stored in localStorage.
 */
export function clearLegacyClientStorage(): void {
  if (typeof window === 'undefined') return
  const keysToRemove = [
    'dishari_user',
    'dishari_logged_in',
    'dishari_cached_docs',
    'dishari_cached_apps',
    'dishari_last_fill_task_id',
  ]
  for (const key of keysToRemove) {
    try {
      localStorage.removeItem(key)
    } catch {
      // ignore storage errors
    }
  }
  try {
    sessionStorage.removeItem('dishari_chat_session')
  } catch {
    // ignore storage errors
  }
}

export async function fetchAllServices(category?: string, query?: string): Promise<Service[]> {
  try {
    const params = new URLSearchParams()
    if (category && category !== 'all') params.append('category', category)
    if (query && query.trim()) params.append('q', query.trim())

    const url = `${API_BASE}/services${params.toString() ? `?${params.toString()}` : ''}`
    const res = await fetch(url, { cache: 'no-store' })

    if (!res.ok) throw new Error(`HTTP error ${res.status}`)
    const data = await res.json()
    if (Array.isArray(data) && data.length > 0) return data
    return ALL_OFFICIAL_SERVICES
  } catch {
    let results = [...ALL_OFFICIAL_SERVICES]
    if (category && category !== 'all') {
      results = results.filter((s) => s.category === category)
    }
    if (query && query.trim()) {
      const q = query.trim().toLowerCase()
      results = results.filter(
        (s) =>
          s.name_bn.toLowerCase().includes(q) ||
          s.name_en.toLowerCase().includes(q) ||
          s.department_bn.toLowerCase().includes(q) ||
          s.department_en.toLowerCase().includes(q)
      )
    }
    return results
  }
}

export async function fetchServiceBySlug(slug: string): Promise<Service | null> {
  try {
    const res = await fetch(`${API_BASE}/services/${encodeURIComponent(slug)}`, { cache: 'no-store' })
    if (res.ok) {
      return await res.json()
    }
    return ALL_OFFICIAL_SERVICES.find((s) => s.slug === slug) || null
  } catch {
    return ALL_OFFICIAL_SERVICES.find((s) => s.slug === slug) || null
  }
}

// ─── AUTHENTICATION (SERVER-AUTHORITATIVE HTTP-ONLY SESSIONS) ───────────────

export async function fetchCurrentUser(): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      credentials: 'include',
      cache: 'no-store',
    })
    if (!res.ok) return null
    const json = await res.json()
    return json?.user ?? null
  } catch {
    return null
  }
}

export async function registerUser(data: {
  fullName: string
  phone: string
  email?: string
  password: string
}): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, false),
      body: JSON.stringify(data),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || 'Registration failed' }
    }
    return { success: true, user: json.user }
  } catch {
    return { success: false, error: 'Unable to reach authentication server' }
  }
}

export async function loginUser(data: {
  identifier: string
  password: string
}): Promise<{ success: boolean; user?: UserProfile; error?: string; code?: string }> {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, false),
      body: JSON.stringify(data),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || 'Login failed', code: json.code }
    }
    return { success: true, user: json.user }
  } catch {
    return { success: false, error: 'Unable to reach authentication server' }
  }
}

export async function logoutUser(): Promise<{ success: boolean }> {
  try {
    await fetch(`${API_BASE}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(false, true),
    })
  } catch {
    // Always clear client state even if server is unreachable
  } finally {
    clearLegacyClientStorage()
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('dishari_auth_change'))
    }
  }
  return { success: true }
}

export async function loginAdmin(adminKey: string): Promise<{
  success: boolean
  error?: string
  expiresAt?: string
}> {
  try {
    const res = await fetch(`${API_BASE}/auth/admin/login`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, false),
      body: JSON.stringify({ adminKey }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || 'Invalid admin credentials' }
    }
    return { success: true, expiresAt: json.expiresAt }
  } catch {
    return { success: false, error: 'Could not connect to server' }
  }
}

export async function updateUserProfile(data: {
  fullName?: string
  email?: string | null
}): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/users/me`, {
      method: 'PUT',
      credentials: 'include',
      headers: buildHeaders(true, true),
      body: JSON.stringify(data),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || 'Failed to update profile' }
    }
    return { success: true, user: json.user }
  } catch {
    return { success: false, error: 'Unable to reach server' }
  }
}

// ─── DOCUMENT LOCKER API (SERVER-AUTHORITATIVE, NO LOCALSTORAGE BASE64) ─────

export function getDocumentDownloadUrl(documentId: number): string {
  return `${API_BASE}/documents/${encodeURIComponent(String(documentId))}/download`
}

export async function fetchDocuments(_userId?: number): Promise<CitizenDocument[]> {
  const res = await fetch(`${API_BASE}/documents`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 401) return []
    throw new Error(`Failed to fetch documents (HTTP ${res.status})`)
  }
  const docs = await res.json()
  return Array.isArray(docs) ? docs : []
}

export async function scanDocumentOCR(payload: {
  imageBase64: string
  mimeType?: string
  docType?: string
  fileName?: string
  externalOcrConsent?: boolean
}): Promise<{
  success: boolean
  document?: Record<string, any>
  source?: string
  status?: string
  requiresReview?: boolean
  confidence?: number
  error?: string
}> {
  try {
    const res = await fetch(`${API_BASE}/documents/scan-ocr`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, true),
      body: JSON.stringify(payload),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return {
        success: false,
        status: json.status || 'error',
        error: json.error || `OCR failed (HTTP ${res.status})`,
      }
    }
    return {
      success: Boolean(json.success),
      document: json.document,
      source: json.source,
      status: json.status,
      requiresReview: json.requiresReview,
      confidence: json.confidence,
      error: json.error,
    }
  } catch {
    return {
      success: false,
      status: 'error',
      error: 'Unable to reach OCR server. Please enter fields manually or retry.',
    }
  }
}

export async function uploadDocument(payload: {
  userId?: number
  docType: DocType
  fileName: string
  fileSize: number
  mimeType: string
  fileData: string
  extractedMeta?: Record<string, any>
}): Promise<{ success: boolean; document?: CitizenDocument; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, true),
      body: JSON.stringify({
        docType: payload.docType,
        fileName: payload.fileName,
        fileData: payload.fileData,
        extractedMeta: payload.extractedMeta,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || `Upload failed (HTTP ${res.status})` }
    }
    return { success: true, document: json.document }
  } catch {
    return { success: false, error: 'Unable to upload document. Please check your connection and try again.' }
  }
}

export async function deleteDocument(id: number): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/documents/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: buildHeaders(false, true),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || `Delete failed (HTTP ${res.status})` }
    }
    return { success: true }
  } catch {
    return { success: false, error: 'Unable to delete document. Server unreachable.' }
  }
}

// ─── CITIZEN APPLICATION DOCKETS ────────────────────────────────────────────

export async function fetchApplications(_userId?: number): Promise<CitizenApplication[]> {
  const res = await fetch(`${API_BASE}/applications`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 401) return []
    throw new Error(`Failed to fetch applications (HTTP ${res.status})`)
  }
  const apps = await res.json()
  return Array.isArray(apps) ? apps : []
}

export async function createApplication(payload: {
  userId?: number
  serviceSlug: string
  serviceNameBn: string
  serviceNameEn: string
  applicantData: Record<string, any>
  documentsAttached: string[]
  officialPortalUrl?: string
}): Promise<{ success: boolean; application?: CitizenApplication; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/applications`, {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(true, true),
      body: JSON.stringify({
        serviceSlug: payload.serviceSlug,
        serviceNameBn: payload.serviceNameBn,
        serviceNameEn: payload.serviceNameEn,
        applicantData: payload.applicantData,
        documentsAttached: payload.documentsAttached,
        officialPortalUrl: payload.officialPortalUrl,
      }),
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { success: false, error: json.error || 'Failed to create application' }
    }
    return { success: true, application: json.application }
  } catch {
    return { success: false, error: 'Unable to reach server. Application was not saved.' }
  }
}

// ─── CITIZEN DEADLINES & WELFARE RADAR ──────────────────────────────────────

export async function fetchDeadlines(): Promise<CitizenDeadline[]> {
  try {
    const res = await fetch(`${API_BASE}/deadlines`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`HTTP error ${res.status}`)
    return await res.json()
  } catch {
    return [
      {
        id: 'tax-return-2026',
        title_bn: 'আয়কর রিটার্ন দাখিল সময়সীমা',
        title_en: 'Income Tax Return Filing Deadline',
        deadline: '2026-11-30',
        category: 'tax',
        urgency: 'high',
        description_bn: 'ব্যক্তিশ্রেণীর সকল করদাতাদের জন্য আয়কর রিটার্ন জমা দেওয়ার জাতীয় শেষ সময়।',
        description_en: 'National deadline for individual taxpayers to file annual tax returns.',
        required_docs: ['TIN Certificate', 'Salary Certificate / Bank Statement'],
        official_link: 'https://etaxnbr.gov.bd',
      },
      {
        id: 'pmet-scholarship-2026',
        title_bn: 'প্রধানমন্ত্রীর শিক্ষা সহায়তা ট্রাস্ট উপবৃত্তি',
        title_en: 'PM Education Assistance Trust Scholarship',
        deadline: '2026-12-15',
        category: 'education',
        urgency: 'medium',
        description_bn: 'মাধ্যমিক ও উচ্চ মাধ্যমিক পর্যায়ের অসচ্ছল মেধাবী শিক্ষার্থীদের আর্থিক সহায়তা প্রদান আবেদন।',
        description_en: 'Scholarship application for underprivileged students in secondary and higher secondary levels.',
        required_docs: ['Birth Certificate', 'Previous Academic Transcript', 'Headmaster Recommendation'],
        official_link: 'https://pmeat.gov.bd',
      },
    ]
  }
}

// ─── AUTOFILL PLAN & SESSIONS ────────────────────────────────────────────────

export async function fetchFillPlan(
  serviceSlug: string,
  _userId?: number,
  overrides?: Record<string, string>
): Promise<FillPlan> {
  const hasOverrides = overrides && Object.keys(overrides).length > 0
  const url = `${API_BASE}/fill-plans/${encodeURIComponent(serviceSlug)}`
  const res = await fetch(url, {
    method: hasOverrides ? 'POST' : 'GET',
    credentials: 'include',
    headers: buildHeaders(hasOverrides, hasOverrides),
    body: hasOverrides ? JSON.stringify({ overrides }) : undefined,
    cache: 'no-store',
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `HTTP error ${res.status}`)
  }
  return res.json()
}

export async function createFillSession(payload: {
  userId?: number
  serviceSlug: string
  serviceNameBn?: string
  serviceNameEn?: string
  officialPortalUrl?: string
  planSnapshot?: Record<string, unknown>
  overrides?: Record<string, string>
}): Promise<{ taskId: string; fillToken: string; expiresAt: string; applicationId: number; docketId: string }> {
  const res = await fetch(`${API_BASE}/fill-sessions`, {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(true, true),
    body: JSON.stringify({
      serviceSlug: payload.serviceSlug,
      overrides: payload.overrides,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `HTTP error ${res.status}`)
  }
  return res.json()
}

export async function fetchLockerProfile(_userId?: number): Promise<Record<string, string>> {
  const res = await fetch(`${API_BASE}/locker/profile`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) {
    if (res.status === 401) return {}
    throw new Error(`Failed to fetch locker profile (HTTP ${res.status})`)
  }
  const data = await res.json()
  return data.fields || {}
}

export async function updateLockerProfile(
  _userId: number | undefined,
  fields: Record<string, string>
): Promise<{ success: boolean; fields: Record<string, string> }> {
  const res = await fetch(`${API_BASE}/locker/profile`, {
    method: 'PUT',
    credentials: 'include',
    headers: buildHeaders(true, true),
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || 'Failed to save profile fields')
  }
  return res.json()
}

export async function fetchFillSession(taskId: string): Promise<{
  session: FillSessionInfo
  events: FillSessionEventItem[]
}> {
  const res = await fetch(`${API_BASE}/fill-sessions/${encodeURIComponent(taskId)}`, {
    credentials: 'include',
    cache: 'no-store',
  })
  if (!res.ok) {
    throw new Error(`HTTP error ${res.status}`)
  }
  return res.json()
}

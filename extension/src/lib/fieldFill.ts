import { validateFileDownloadUrl } from './security'

export type FieldType = 'text' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'date' | 'file'

export interface FieldFillSpec {
  from: string
  selector: string
  type: FieldType
  labelBn?: string
  labelEn?: string
  format?: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'DD-MM-YYYY'
  valueMap?: Record<string, string>
}

export interface FilePayload {
  key: string
  url: string
  fileName?: string
  mimeType?: string
}

export interface FillResult {
  ok: boolean
  status: 'filled' | 'skipped_missing' | 'skipped_unmapped' | 'error'
  reason?: string
}

export function isTodoSelector(selector: string): boolean {
  return !selector || selector.trim().toUpperCase().includes('TODO')
}

export function formatDateValue(
  raw: string,
  targetFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'DD-MM-YYYY' = 'YYYY-MM-DD'
): string {
  const trimmed = raw.trim()
  let yyyy = ''
  let mm = ''
  let dd = ''

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed)
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed)

  if (isoMatch) {
    yyyy = isoMatch[1]
    mm = isoMatch[2].padStart(2, '0')
    dd = isoMatch[3].padStart(2, '0')
  } else if (dmyMatch) {
    dd = dmyMatch[1].padStart(2, '0')
    mm = dmyMatch[2].padStart(2, '0')
    yyyy = dmyMatch[3]
  } else {
    return trimmed
  }

  if (targetFormat === 'DD/MM/YYYY') return `${dd}/${mm}/${yyyy}`
  if (targetFormat === 'DD-MM-YYYY') return `${dd}-${mm}-${yyyy}`
  return `${yyyy}-${mm}-${dd}`
}

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value')
  if (descriptor?.set) {
    descriptor.set.call(el, value)
  } else {
    el.value = value
  }
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

function resolveSelectValue(
  selectEl: HTMLSelectElement,
  rawValue: string,
  valueMap?: Record<string, string>
): string | null {
  const mapped = valueMap?.[rawValue] ?? valueMap?.[rawValue.trim()] ?? rawValue
  const options = Array.from(selectEl.options)

  // 1. Exact value match
  const byValue = options.find((opt) => opt.value === mapped)
  if (byValue) return byValue.value

  // 2. Case-insensitive label / text match fallback
  const needle = mapped.trim().toLowerCase()
  const rawNeedle = rawValue.trim().toLowerCase()
  const byText = options.find((opt) => {
    const text = opt.text.trim().toLowerCase()
    return text === needle || text === rawNeedle || text.includes(needle) || text.includes(rawNeedle)
  })
  return byText ? byText.value : null
}

async function fillFileInput(inputEl: HTMLInputElement, fileInfo: FilePayload): Promise<FillResult> {
  try {
    const safeUrl = validateFileDownloadUrl(fileInfo.url)
    if (!safeUrl) {
      return { ok: false, status: 'error', reason: 'Disallowed file download URL origin' }
    }
    const res = await fetch(safeUrl, { credentials: 'omit' })
    if (!res.ok) {
      return { ok: false, status: 'error', reason: `File fetch failed (${res.status})` }
    }
    const blob = await res.blob()
    const fileName = fileInfo.fileName || `${fileInfo.key}.png`
    const mimeType = fileInfo.mimeType || blob.type || 'application/octet-stream'
    const file = new File([blob], fileName, { type: mimeType })

    const dt = new DataTransfer()
    dt.items.add(file)
    inputEl.files = dt.files
    inputEl.dispatchEvent(new Event('change', { bubbles: true }))
    return { ok: true, status: 'filled' }
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      reason: err instanceof Error ? err.message : 'File upload failed',
    }
  }
}

export async function fillField(
  spec: FieldFillSpec,
  rawValue: unknown,
  filesByKey: Record<string, FilePayload> = {},
  env: 'mock' | 'live' = 'mock'
): Promise<FillResult> {
  if (isTodoSelector(spec.selector)) {
    return {
      ok: false,
      status: 'skipped_unmapped',
      reason: env === 'live' ? 'Live selector not yet mapped (TODO_SELECTOR)' : 'Unmapped selector',
    }
  }

  if (spec.type === 'file') {
    const fileInfo = filesByKey[spec.from]
    if (!fileInfo || !fileInfo.url) {
      return { ok: false, status: 'skipped_missing', reason: 'Missing file in locker' }
    }
    const el = document.querySelector(spec.selector)
    if (!(el instanceof HTMLInputElement)) {
      return { ok: false, status: 'error', reason: 'File input element not found' }
    }
    return fillFileInput(el, fileInfo)
  }

  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { ok: false, status: 'skipped_missing', reason: 'Missing value' }
  }

  const strVal = String(rawValue)

  if (spec.type === 'radio') {
    const radios = Array.from(document.querySelectorAll(spec.selector)) as HTMLInputElement[]
    if (radios.length === 0) {
      return { ok: false, status: 'error', reason: 'Radio group not found' }
    }
    const mapped = spec.valueMap?.[strVal] ?? strVal
    const target = radios.find(
      (r) => r.value === mapped || r.value.toLowerCase() === mapped.toLowerCase()
    )
    if (!target) {
      return { ok: false, status: 'error', reason: 'Matching radio option not found' }
    }
    target.checked = true
    target.dispatchEvent(new Event('change', { bubbles: true }))
    target.dispatchEvent(new Event('click', { bubbles: true }))
    return { ok: true, status: 'filled' }
  }

  const el = document.querySelector(spec.selector)
  if (!el) {
    return { ok: false, status: 'error', reason: 'Element not found' }
  }

  if (spec.type === 'checkbox') {
    if (!(el instanceof HTMLInputElement)) {
      return { ok: false, status: 'error', reason: 'Expected checkbox input element' }
    }
    const shouldCheck = strVal === 'true' || strVal === '1' || strVal.toLowerCase() === 'yes'
    el.checked = shouldCheck
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return { ok: true, status: 'filled' }
  }

  if (spec.type === 'select') {
    if (!(el instanceof HTMLSelectElement)) {
      return { ok: false, status: 'error', reason: 'Expected select element' }
    }
    const resolved = resolveSelectValue(el, strVal, spec.valueMap)
    if (resolved === null) {
      return { ok: false, status: 'error', reason: 'Matching select option not found' }
    }
    setNativeValue(el, resolved)
    return { ok: true, status: 'filled' }
  }

  if (spec.type === 'date') {
    if (!(el instanceof HTMLInputElement)) {
      return { ok: false, status: 'error', reason: 'Expected date input element' }
    }
    const formatted = formatDateValue(strVal, spec.format ?? (el.type === 'date' ? 'YYYY-MM-DD' : 'DD/MM/YYYY'))
    setNativeValue(el, formatted)
    return { ok: true, status: 'filled' }
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    setNativeValue(el, strVal)
    return { ok: true, status: 'filled' }
  }

  return { ok: false, status: 'error', reason: 'Unsupported element type' }
}

import { validateFileDownloadUrl } from './security'
import { normalizeMatchText } from './normalize'
import { safeClick } from './safeClick'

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

export type ReasonCode =
  | 'element_not_found'
  | 'option_not_found'
  | 'option_ambiguous'
  | 'file_fetch_failed'
  | 'file_rejected'
  | 'not_filled_after_set'

export interface FillResult {
  ok: boolean
  status: 'filled' | 'skipped_missing' | 'skipped_unmapped' | 'error'
  reason?: string
  reasonCode?: ReasonCode
  candidates?: string[]
}

export type FetchFileBytesFn = (
  url: string
) => Promise<{ ok: boolean; bytes?: Uint8Array; mimeType?: string; error?: string }>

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

export type SelectResolution =
  | { status: 'matched'; value: string }
  | { status: 'ambiguous'; candidates: string[] }
  | { status: 'not_found' }

export function resolveSelectValue(
  selectEl: HTMLSelectElement,
  rawValue: string,
  valueMap?: Record<string, string>,
  env: 'mock' | 'live' = 'mock'
): SelectResolution {
  const mapped = env === 'mock' ? (valueMap?.[rawValue] ?? valueMap?.[rawValue.trim()] ?? rawValue) : rawValue
  const options = Array.from(selectEl.options).filter((o) => !o.disabled)

  // 1. Exact value match
  const byValue = options.find((opt) => opt.value === mapped && opt.value !== '')
  if (byValue) return { status: 'matched', value: byValue.value }

  const needles = Array.from(new Set([normalizeMatchText(mapped), normalizeMatchText(rawValue)].filter(Boolean)))
  if (needles.length === 0) return { status: 'not_found' }

  // 2. Exact normalized text match
  const exactMatches = options.filter((opt) => {
    const normOpt = normalizeMatchText(opt.text)
    return normOpt && needles.includes(normOpt)
  })
  if (exactMatches.length === 1) return { status: 'matched', value: exactMatches[0].value }
  if (exactMatches.length > 1) {
    return { status: 'ambiguous', candidates: exactMatches.map((o) => o.text.trim()) }
  }

  // 3. Normalized substring match (never guess if 2+ candidates match)
  const partialMatches = options.filter((opt) => {
    const normOpt = normalizeMatchText(opt.text)
    if (!normOpt || opt.value === '') return false
    return needles.some((n) => normOpt.includes(n) || n.includes(normOpt))
  })
  if (partialMatches.length === 1) return { status: 'matched', value: partialMatches[0].value }
  if (partialMatches.length > 1) {
    return { status: 'ambiguous', candidates: partialMatches.map((o) => o.text.trim()) }
  }

  return { status: 'not_found' }
}

export function waitForSelectOptions(selectEl: HTMLSelectElement, timeoutMs = 8000): Promise<boolean> {
  const hasRealOptions = () =>
    Array.from(selectEl.options).some((o) => o.value !== '' && !o.disabled)

  if (hasRealOptions()) return Promise.resolve(true)

  return new Promise((resolve) => {
    let settled = false
    const done = (ok: boolean) => {
      if (settled) return
      settled = true
      observer.disconnect()
      clearTimeout(timer)
      resolve(ok)
    }

    const observer = new MutationObserver(() => {
      if (hasRealOptions()) done(true)
    })
    observer.observe(selectEl, { childList: true, subtree: true })

    const timer = setTimeout(() => done(hasRealOptions()), timeoutMs)
  })
}

function getControlLabelText(el: HTMLElement): string {
  const id = el.id
  if (id) {
    const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id.replace(/([^\w-])/g, '\\$1')
    const lbl = document.querySelector(`label[for="${escapedId}"]`)
    if (lbl) return (lbl.textContent || '').trim()
  }
  const parentLabel = el.closest('label')
  if (parentLabel) return (parentLabel.textContent || '').trim()
  return el.getAttribute('aria-label') || ''
}

function fileMatchesAccept(fileName: string, mimeType: string, acceptAttr: string): boolean {
  if (!acceptAttr.trim()) return true
  const tokens = acceptAttr
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  const lowerName = fileName.toLowerCase()
  const lowerMime = mimeType.toLowerCase()

  return tokens.some((tok) => {
    if (tok.startsWith('.')) return lowerName.endsWith(tok)
    if (tok.endsWith('/*')) return lowerMime.startsWith(tok.slice(0, -1))
    return lowerMime === tok
  })
}

async function fillFileInput(
  inputEl: HTMLInputElement,
  fileInfo: FilePayload,
  fetchFileBytes?: FetchFileBytesFn
): Promise<FillResult> {
  try {
    let bytes: Uint8Array
    let detectedMime = fileInfo.mimeType || 'application/octet-stream'

    if (fetchFileBytes) {
      const fetched = await fetchFileBytes(fileInfo.url)
      if (!fetched.ok || !fetched.bytes) {
        return {
          ok: false,
          status: 'error',
          reasonCode: 'file_fetch_failed',
          reason: fetched.error || 'File fetch failed in background',
        }
      }
      bytes = fetched.bytes
      if (fetched.mimeType) detectedMime = fetched.mimeType
    } else {
      const res = await fetch(fileInfo.url)
      if (!res.ok) {
        return { ok: false, status: 'error', reasonCode: 'file_fetch_failed', reason: `File fetch failed (${res.status})` }
      }
      const buf = await res.arrayBuffer()
      bytes = new Uint8Array(buf)
      if (!fileInfo.mimeType && res.headers.get('content-type')) {
        detectedMime = res.headers.get('content-type')!
      }
    }

    const fileName = fileInfo.fileName || `${fileInfo.key}.png`
    const accept = inputEl.getAttribute('accept') || ''
    if (accept && !fileMatchesAccept(fileName, detectedMime, accept)) {
      return { ok: false, status: 'error', reasonCode: 'file_rejected', reason: 'File type does not match accept' }
    }

    const maxBytesAttr = inputEl.getAttribute('data-max-bytes') || inputEl.getAttribute('max')
    const maxBytes = maxBytesAttr ? Number(maxBytesAttr) : 0
    if (Number.isFinite(maxBytes) && maxBytes > 0 && bytes.byteLength > maxBytes) {
      return { ok: false, status: 'error', reasonCode: 'file_rejected', reason: 'File exceeds max size' }
    }

    const blobPart = new Uint8Array(bytes).buffer
    const file = new File([blobPart], fileName, { type: detectedMime })
    const dt = new DataTransfer()
    dt.items.add(file)
    inputEl.files = dt.files
    inputEl.dispatchEvent(new Event('change', { bubbles: true }))

    if (!inputEl.files || inputEl.files.length === 0) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'File input did not accept file' }
    }
    return { ok: true, status: 'filled' }
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      reasonCode: 'file_fetch_failed',
      reason: err instanceof Error ? err.message : 'File upload failed',
    }
  }
}

export async function fillField(
  spec: FieldFillSpec,
  rawValue: unknown,
  filesByKey: Record<string, FilePayload> = {},
  env: 'mock' | 'live' = 'mock',
  options?: { fetchFileBytes?: FetchFileBytesFn; forceRefill?: boolean }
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
      return { ok: false, status: 'error', reasonCode: 'element_not_found', reason: 'File input element not found' }
    }
    if (el.files && el.files.length > 0 && !options?.forceRefill) {
      return { ok: true, status: 'filled' }
    }
    return fillFileInput(el, fileInfo, options?.fetchFileBytes)
  }

  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return { ok: false, status: 'skipped_missing', reason: 'Missing value' }
  }

  const strVal = String(rawValue)

  if (spec.type === 'radio') {
    const radios = Array.from(document.querySelectorAll(spec.selector)) as HTMLInputElement[]
    if (radios.length === 0) {
      return { ok: false, status: 'error', reasonCode: 'element_not_found', reason: 'Radio group not found' }
    }
    const mapped = env === 'mock' ? (spec.valueMap?.[strVal] ?? strVal) : strVal
    const normNeedles = [normalizeMatchText(mapped), normalizeMatchText(strVal)].filter(Boolean)

    const target = radios.find((r) => {
      if (r.value === mapped || r.value.toLowerCase() === mapped.toLowerCase()) return true
      const lbl = normalizeMatchText(getControlLabelText(r))
      return lbl && normNeedles.includes(lbl)
    })
    if (!target) {
      return { ok: false, status: 'error', reasonCode: 'option_not_found', reason: 'Matching radio option not found' }
    }
    const alreadyChecked = radios.find((r) => r.checked)
    if (alreadyChecked === target) return { ok: true, status: 'filled' }
    if (alreadyChecked && !options?.forceRefill) return { ok: true, status: 'filled' }

    safeClick(target, 'tick')
    if (!target.checked) {
      safeClick(target, 'tick')
    }
    if (!target.checked) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Radio did not check' }
    }
    return { ok: true, status: 'filled' }
  }

  const el = document.querySelector(spec.selector)
  if (!el) {
    return { ok: false, status: 'error', reasonCode: 'element_not_found', reason: 'Element not found' }
  }

  if (spec.type === 'checkbox') {
    if (!(el instanceof HTMLInputElement)) {
      return { ok: false, status: 'error', reason: 'Expected checkbox input element' }
    }
    const shouldCheck = strVal === 'true' || strVal === '1' || strVal.toLowerCase() === 'yes'
    if (el.checked !== shouldCheck) {
      safeClick(el, 'tick')
      if (el.checked !== shouldCheck) {
        safeClick(el, 'tick')
      }
    }
    if (el.checked !== shouldCheck) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Checkbox state unchanged' }
    }
    return { ok: true, status: 'filled' }
  }

  if (spec.type === 'select' && el instanceof HTMLSelectElement) {
    await waitForSelectOptions(el, 8000)
    const resolution = resolveSelectValue(el, strVal, spec.valueMap, env)
    if (resolution.status === 'ambiguous') {
      return {
        ok: false,
        status: 'error',
        reasonCode: 'option_ambiguous',
        candidates: resolution.candidates,
        reason: 'Multiple matching select options found',
      }
    }
    if (resolution.status === 'not_found') {
      return { ok: false, status: 'error', reasonCode: 'option_not_found', reason: 'Matching select option not found' }
    }

    if (el.value === resolution.value) {
      return { ok: true, status: 'filled' }
    }
    if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
      return { ok: true, status: 'filled' }
    }

    setNativeValue(el, resolution.value)
    if (el.value !== resolution.value) {
      setNativeValue(el, resolution.value)
    }
    if (el.value !== resolution.value) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Select value did not stick' }
    }
    el.dataset.dishariFilledValue = resolution.value
    return { ok: true, status: 'filled' }
  }

  if (spec.type === 'date' && el instanceof HTMLInputElement) {
    if (el.readOnly) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Readonly date picker' }
    }
    const formatted = formatDateValue(strVal, spec.format ?? (el.type === 'date' ? 'YYYY-MM-DD' : 'DD/MM/YYYY'))
    if (el.value === formatted) return { ok: true, status: 'filled' }
    if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
      return { ok: true, status: 'filled' }
    }

    setNativeValue(el, formatted)
    if (el.value !== formatted) {
      setNativeValue(el, formatted)
    }
    if (el.value !== formatted) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Date input rejected value' }
    }
    el.dataset.dishariFilledValue = formatted
    return { ok: true, status: 'filled' }
  }

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    if (el.readOnly) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Readonly input' }
    }
    if (normalizeMatchText(el.value) === normalizeMatchText(strVal)) {
      return { ok: true, status: 'filled' }
    }
    if (el.dataset.dishariFilledValue && el.value !== el.dataset.dishariFilledValue && !options?.forceRefill) {
      return { ok: true, status: 'filled' }
    }

    setNativeValue(el, strVal)
    if (el.value !== strVal) {
      setNativeValue(el, strVal)
    }
    if (el.value !== strVal) {
      return { ok: false, status: 'error', reasonCode: 'not_filled_after_set', reason: 'Input value did not stick' }
    }
    el.dataset.dishariFilledValue = strVal
    return { ok: true, status: 'filled' }
  }

  return { ok: false, status: 'error', reasonCode: 'element_not_found', reason: 'Unsupported element type' }
}

import { redactSensitiveText } from '../lib/redact'
import type { PageSnapshot, SnapshotButton, SnapshotField, SnapshotLink } from '../types/messages'

const MAX_SNAPSHOT_BYTES = 6000
const SENSITIVE_ATTR_RE = /password|passwd|otp|pin|cvv|card|payment|captcha|recaptcha|security.?code/i

function isElementVisible(el: Element): boolean {
  const htmlEl = el as HTMLElement
  if (htmlEl.hidden) return false
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return false
  }
  return true
}

function getFieldLabel(doc: Document, el: Element): string {
  const id = el.getAttribute('id')
  if (id) {
    const labelEl = doc.querySelector(`label[for="${id.replace(/"/g, '\\"')}"]`)
    if (labelEl?.textContent) return labelEl.textContent.trim()
  }
  const parentLabel = el.closest('label')
  if (parentLabel?.textContent) return parentLabel.textContent.trim()
  const aria = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || id || ''
  return aria.trim()
}

function getFieldError(el: Element): string | undefined {
  const ariaInvalid = el.getAttribute('aria-invalid') === 'true'
  const describedBy = el.getAttribute('aria-errormessage') || el.getAttribute('aria-describedby')
  if (describedBy && el.ownerDocument) {
    const errEl = el.ownerDocument.getElementById(describedBy)
    if (errEl?.textContent?.trim()) {
      return redactSensitiveText(errEl.textContent.trim()).slice(0, 120)
    }
  }
  const container = el.closest('.form-group, .field, .input-group, div')
  const errChild = container?.querySelector('.error, .invalid-feedback, .text-danger, [role="alert"]')
  if (errChild?.textContent?.trim()) {
    return redactSensitiveText(errChild.textContent.trim()).slice(0, 120)
  }
  if (ariaInvalid) return 'Validation error'
  return undefined
}

function isSensitiveField(el: Element, label: string): boolean {
  const tag = el.tagName.toLowerCase()
  const type = (el.getAttribute('type') || (tag === 'select' ? 'select' : tag)).toLowerCase()
  if (type === 'password' || type === 'hidden') return true
  const name = el.getAttribute('name') || ''
  const id = el.getAttribute('id') || ''
  const autocomplete = el.getAttribute('autocomplete') || ''
  return (
    SENSITIVE_ATTR_RE.test(type) ||
    SENSITIVE_ATTR_RE.test(name) ||
    SENSITIVE_ATTR_RE.test(id) ||
    SENSITIVE_ATTR_RE.test(label) ||
    SENSITIVE_ATTR_RE.test(autocomplete)
  )
}

function isFieldFilled(el: Element): boolean {
  const tag = el.tagName.toLowerCase()
  if (tag === 'input') {
    const input = el as HTMLInputElement
    const type = (input.type || 'text').toLowerCase()
    if (type === 'checkbox' || type === 'radio') return Boolean(input.checked)
    return Boolean(input.value && input.value.trim().length > 0)
  }
  if (tag === 'textarea') {
    return Boolean((el as HTMLTextAreaElement).value?.trim().length)
  }
  if (tag === 'select') {
    const sel = el as HTMLSelectElement
    return Boolean(sel.value && sel.value.trim().length > 0)
  }
  return false
}

function sanitizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    return ''
  }
}

export function buildPageSnapshot(
  doc: Document,
  rawUrl: string,
  refMap?: Map<string, Element>
): PageSnapshot {
  if (refMap) refMap.clear()
  let counter = 0
  const assignRef = (el: Element): string => {
    counter += 1
    const ref = `e${counter}`
    if (refMap) refMap.set(ref, el)
    return ref
  }

  const headings: string[] = []
  doc.querySelectorAll('h1, h2, h3').forEach((h) => {
    if (!isElementVisible(h)) return
    const txt = redactSensitiveText((h.textContent || '').replace(/\s+/g, ' ').trim())
    if (txt && headings.length < 10) headings.push(txt.slice(0, 120))
  })

  const stepEl = doc.querySelector('.step-title, .active-step, [aria-current="step"], h2, h1')
  const stepHeading = stepEl?.textContent
    ? redactSensitiveText(stepEl.textContent.replace(/\s+/g, ' ').trim()).slice(0, 120)
    : undefined

  const progressEl = doc.querySelector('.progress, .stepper, [role="progressbar"]')
  const progressText = progressEl?.textContent
    ? redactSensitiveText(progressEl.textContent.replace(/\s+/g, ' ').trim()).slice(0, 80)
    : undefined

  const fields: SnapshotField[] = []
  doc.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!isElementVisible(el)) return
    const label = getFieldLabel(doc, el)
    if (isSensitiveField(el, label)) return
    const tag = el.tagName.toLowerCase()
    const type = (el.getAttribute('type') || (tag === 'select' ? 'select' : tag)).toLowerCase()
    const ref = assignRef(el)
    const err = getFieldError(el)
    fields.push({
      ref,
      label: redactSensitiveText(label).slice(0, 100) || type,
      type,
      required: el.hasAttribute('required') || el.getAttribute('aria-required') === 'true',
      filled: isFieldFilled(el),
      ...(err ? { error: err } : {}),
    })
  })

  const buttons: SnapshotButton[] = []
  doc.querySelectorAll('button, input[type="submit"], input[type="button"], [role="button"]').forEach((el) => {
    if (!isElementVisible(el)) return
    const rawText =
      el.tagName.toLowerCase() === 'input'
        ? (el as HTMLInputElement).value
        : (el.textContent || '').replace(/\s+/g, ' ').trim()
    const text = redactSensitiveText(rawText).slice(0, 70)
    if (!text) return
    if (buttons.length >= 25) return
    const ref = assignRef(el)
    buttons.push({ ref, text })
  })

  const links: SnapshotLink[] = []
  doc.querySelectorAll('a[href]').forEach((el) => {
    if (!isElementVisible(el)) return
    const text = redactSensitiveText((el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 70)
    if (!text) return
    if (links.length >= 15) return
    const ref = assignRef(el)
    links.push({ ref, text })
  })

  const messages: string[] = []
  doc.querySelectorAll('[role="alert"], .alert, .error, .warning, .info, .help-text, .form-text').forEach((el) => {
    if (!isElementVisible(el)) return
    const text = redactSensitiveText((el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 160)
    if (text && !messages.includes(text) && messages.length < 15) {
      messages.push(text)
    }
  })

  const snapshot: PageSnapshot = {
    url: sanitizeUrl(rawUrl),
    title: redactSensitiveText(doc.title || '').slice(0, 140),
    ...(stepHeading ? { stepHeading } : {}),
    ...(progressText ? { progressText } : {}),
    headings,
    fields,
    buttons,
    links,
    messages,
  }

  // Enforce ~6 KB cap
  while (JSON.stringify(snapshot).length > MAX_SNAPSHOT_BYTES) {
    if (snapshot.links.length > 0) {
      snapshot.links.pop()
    } else if (snapshot.messages.length > 0) {
      snapshot.messages.pop()
    } else if (snapshot.headings.length > 1) {
      snapshot.headings.pop()
    } else if (snapshot.buttons.length > 5) {
      snapshot.buttons.pop()
    } else if (snapshot.fields.length > 5) {
      snapshot.fields.pop()
    } else {
      break
    }
  }

  return snapshot
}

export function resolveSnapshotRefElement(ref: string, refMap: Map<string, Element>): Element | null {
  if (!/^e\d{1,4}$/.test(ref)) return null
  const el = refMap.get(ref)
  if (!el || !el.isConnected) return null
  return el
}

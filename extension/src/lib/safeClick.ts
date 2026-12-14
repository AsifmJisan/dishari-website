export type SafeClickIntent = 'tick' | 'menu' | 'next'

export interface SafeClickOptions {
  stepIsFinal?: boolean
  stepRequiredComplete?: boolean
  isMarkedNext?: boolean
  neverClickSelectors?: string[]
}

export interface SafeClickResult {
  ok: boolean
  reasonCode?:
    | 'not_an_element'
    | 'forbidden_label_or_attr'
    | 'never_click_selector'
    | 'final_step_blocked'
    | 'next_not_allowed'
}

const FORBIDDEN_CLICK_RE =
  /জমা|সাবমিট|submit|confirm|নিশ্চিত|আবেদন করুন|pay|পেমেন্ট|ফি পরিশোধ|verify|যাচাই|otp|ওটিপি/i

let lastExtensionClickAt = 0

export function wasRecentExtensionClick(windowMs = 400): boolean {
  return Date.now() - lastExtensionClickAt <= windowMs
}

export function isForbiddenElement(
  el: Element,
  opts?: Pick<SafeClickOptions, 'stepIsFinal' | 'neverClickSelectors'>
): SafeClickResult['reasonCode'] | null {
  const text = (el.textContent || '').trim()
  const value = el.getAttribute('value') || ''
  const id = el.id || ''
  const name = el.getAttribute('name') || ''
  const cls = typeof el.className === 'string' ? el.className : ''

  if ([text, value, id, name, cls].some((s) => FORBIDDEN_CLICK_RE.test(s))) {
    return 'forbidden_label_or_attr'
  }

  if (opts?.neverClickSelectors) {
    for (const sel of opts.neverClickSelectors) {
      if (!sel || sel === 'TODO_SELECTOR') continue
      try {
        if (el.matches(sel)) return 'never_click_selector'
      } catch {
        // ignore invalid selector
      }
    }
  }

  if (opts?.stepIsFinal && el.matches('button[type="submit"], input[type="submit"]')) {
    return 'final_step_blocked'
  }

  return null
}

/**
 * Single gated click helper for the entire extension.
 * Never clicks submit, confirm, pay, verify, OTP, or final-step controls.
 */
export function safeClick(
  el: Element | null,
  intent: SafeClickIntent,
  opts?: SafeClickOptions
): SafeClickResult {
  if (!(el instanceof HTMLElement)) {
    return { ok: false, reasonCode: 'not_an_element' }
  }

  const forbidden = isForbiddenElement(el, opts)
  if (forbidden) {
    return { ok: false, reasonCode: forbidden }
  }

  if (intent === 'next') {
    if (opts?.stepIsFinal) {
      return { ok: false, reasonCode: 'final_step_blocked' }
    }
    if (!opts?.isMarkedNext || opts?.stepRequiredComplete === false) {
      return { ok: false, reasonCode: 'next_not_allowed' }
    }
  }

  lastExtensionClickAt = Date.now()
  el.click()
  return { ok: true }
}

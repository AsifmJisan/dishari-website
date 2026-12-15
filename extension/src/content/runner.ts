import { getMap } from '../maps'
import type { FormFieldMap, FormStep } from '../maps/schema'
import { fillField, isTodoSelector, type FetchFileBytesFn, type FilePayload } from '../lib/fieldFill'
import { normalizeMatchText } from '../lib/normalize'
import { narrateEvent, type NarrationEvent } from '../lib/narration'
import { isForbiddenElement, safeClick, wasRecentExtensionClick } from '../lib/safeClick'
import { removeOverlay, updateOverlay } from './overlay'
import { glideCursorTo, prefersReducedMotion, removeAiCursor, typeDemoText } from './aiCursor'
import { buildPageSnapshot, resolveSnapshotRefElement } from './snapshot'
import type { FieldResultEntry, FillPlan, RunState, RuntimeMessage } from '../types/messages'

const snapshotRefMap = new Map<string, Element>()

let fieldMap: FormFieldMap | null = null
const SESSION_PROGRESS_KEY = 'dishari_runner_progress'
const INACTIVITY_TIMEOUT_MS = 20 * 60 * 1000

interface RunnerProgress {
  runId: string
  completedSteps: string[]
  fieldResults: Record<string, FieldResultEntry>
  announcedReview: boolean
  announcedCaptcha: boolean
  choices: Record<string, string>
}

let activeAssistResolver: ((action: { type: 'resume' } | { type: 'choice'; fieldFrom: string; choice: string }) => void) | null = null
let highlightedElements: HTMLElement[] = []

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

let activeEnv: 'mock' | 'live' = 'mock'
let isRunnerActive = false
const isEmbedded = window.top !== window.self

function getSelectorForEnv(mockSel?: string, liveSel?: string): string {
  return activeEnv === 'live' ? (liveSel ?? 'TODO_SELECTOR') : (mockSel ?? 'TODO_SELECTOR')
}

function clearHighlights(): void {
  for (const el of highlightedElements) {
    el.style.outline = ''
    el.style.outlineOffset = ''
  }
  highlightedElements = []
}

function highlightElement(selector: string, color = '#006A4E'): void {
  if (isTodoSelector(selector)) return
  const el = document.querySelector(selector)
  if (el instanceof HTMLElement) {
    el.style.outline = `3px solid ${color}`
    el.style.outlineOffset = '3px'
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (isEmbedded) {
      chrome.runtime.sendMessage({ type: 'SCROLL_IFRAME_INTO_VIEW' } satisfies RuntimeMessage).catch(() => {})
    }
    if (!highlightedElements.includes(el)) {
      highlightedElements.push(el)
    }
  }
}

let overlayStepIndex = 1
let overlayTotalSteps = 1
let overlayStepLabel = 'প্রস্তুত'

async function emitEvent(
  event: NarrationEvent,
  patch?: Extract<RuntimeMessage, { type: 'RUNNER_LOG_EVENT' }>['patch']
): Promise<void> {
  const entry = narrateEvent(event)
  if (patch?.currentStepIndex) overlayStepIndex = patch.currentStepIndex
  if (patch?.totalFieldCount && fieldMap) overlayTotalSteps = fieldMap.steps.length
  if (patch?.stepLabelBn) overlayStepLabel = patch.stepLabelBn
  if (!isEmbedded) {
    updateOverlay({
      stepIndex: overlayStepIndex,
      totalSteps: fieldMap?.steps.length || overlayTotalSteps,
      stepLabelBn: overlayStepLabel,
      sentenceBn: entry.messageBn,
      needsYouBn: patch?.needsYou?.messageBn || patch?.checkpointMessageBn || null,
    })
  }
  await chrome.runtime.sendMessage({
    type: 'RUNNER_LOG_EVENT',
    entry,
    patch,
  } satisfies RuntimeMessage)
}

function isElementVisible(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const style = window.getComputedStyle(el)
  if (style.display === 'none' || style.visibility === 'hidden') return false
  return el.offsetParent !== null || style.position === 'fixed'
}

function isStepActive(step: FormStep): boolean {
  const sel = getSelectorForEnv(step.detect.selector, step.detect.liveSelector)
  if (!isTodoSelector(sel)) {
    return isElementVisible(document.querySelector(sel))
  }
  if (activeEnv === 'live') {
    const bodyText = document.body?.innerText || ''
    if (step.id === 'child' && (bodyText.includes('নিবন্ধনাধীন ব্যক্তির পরিচিতি') || bodyText.includes('নামের প্রথম অংশ'))) {
      return true
    }
    if (step.id === 'parents' && (bodyText.includes('পিতার তথ্য') || bodyText.includes('মাতার তথ্য'))) {
      return true
    }
    if (step.id === 'documents' && document.querySelector('input[type="file"]')) {
      return true
    }
  }
  if (step.detect.urlIncludes && window.location.href.includes(step.detect.urlIncludes)) {
    return true
  }
  if (step.detect.textIncludes && document.body.innerText.includes(step.detect.textIncludes)) {
    return true
  }
  return false
}

function getVisibleControlLabel(el: Element): string {
  const id = el.id || ''
  if (id) {
    const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`)
    if (lbl) return (lbl.textContent || '').trim()
  }
  const parentLabel = el.closest('label')
  if (parentLabel) return (parentLabel.textContent || '').trim()
  const prevTd = el.closest('td')?.previousElementSibling
  if (prevTd) return (prevTd.textContent || '').trim()
  const formGroup = el.closest('.form-group, .field, .row, div')
  const groupLabel = formGroup?.querySelector('label')
  if (groupLabel) return (groupLabel.textContent || '').trim()
  return el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''
}

function splitNameParts(fullName: unknown): { first: string; last: string } {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return { first: parts[0] || '', last: parts[0] || '' }
  return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] }
}

function resolveLiveValueForLabel(label: string, values: Record<string, unknown>): { key: string; value: unknown } | null {
  const norm = normalizeMatchText(label)
  if (!norm) return null

  const childBn = splitNameParts(values['child.nameBn'])
  const childEn = splitNameParts(values['child.nameEn'])

  if (norm.includes('নামের প্রথম অংশ') && norm.includes('বাংলা')) return { key: 'child.nameBn.first', value: childBn.first }
  if (norm.includes('নামের শেষ অংশ') && norm.includes('বাংলা')) return { key: 'child.nameBn.last', value: childBn.last }
  if (norm.includes('নামের প্রথম অংশ') && norm.includes('ইংরেজি')) return { key: 'child.nameEn.first', value: childEn.first }
  if (norm.includes('নামের শেষ অংশ') && norm.includes('ইংরেজি')) return { key: 'child.nameEn.last', value: childEn.last }
  if (norm.includes('জন্ম তারিখ') || norm.includes('date of birth')) return { key: 'child.dob', value: values['child.dob'] }
  if (norm.includes('কততম সন্তান') || norm.includes('birth order')) return { key: 'child.birthOrder', value: values['child.birthOrder'] }
  if (norm.includes('লিঙ্গ') || norm.includes('gender')) return { key: 'child.gender', value: values['child.gender'] }
  if (norm.includes('বিভাগ') || norm.includes('division')) return { key: 'office.division', value: values['office.division'] }
  if (norm.includes('জেলা') || norm.includes('district')) return { key: 'office.district', value: values['office.district'] }
  if (norm.includes('উপজেলা') || norm.includes('upazila')) return { key: 'office.upazila', value: values['office.upazila'] }
  if ((norm.includes('বাসা') || norm.includes('সড়ক') || norm.includes('road')) && norm.includes('ইংরেজি')) {
    return { key: 'child.addressEn', value: values['child.addressEn'] }
  }
  if (norm.includes('বাসা') || norm.includes('সড়ক')) return { key: 'child.addressBn', value: values['child.addressBn'] }
  if (norm.includes('পিতার নাম') && norm.includes('ইংরেজি')) return { key: 'father.nameEn', value: values['father.nameEn'] }
  if (norm.includes('পিতার নাম')) return { key: 'father.nameBn', value: values['father.nameBn'] }
  if (norm.includes('পিতার') && (norm.includes('এনআইডি') || norm.includes('জাতীয় পরিচয়'))) return { key: 'father.nid', value: values['father.nid'] }
  if (norm.includes('মাতার নাম') && norm.includes('ইংরেজি')) return { key: 'mother.nameEn', value: values['mother.nameEn'] }
  if (norm.includes('মাতার নাম')) return { key: 'mother.nameBn', value: values['mother.nameBn'] }
  if (norm.includes('মাতার') && (norm.includes('এনআইডি') || norm.includes('জাতীয় পরিচয়'))) return { key: 'mother.nid', value: values['mother.nid'] }
  return null
}

function detectGenericCheckpoint(type: 'captcha' | 'otp' | 'payment'): string | null {
  if (type === 'captcha') {
    const iframeOrImg = document.querySelector(
      'iframe[src*="recaptcha" i], iframe[src*="hcaptcha" i], img[src*="captcha" i]'
    )
    if (isElementVisible(iframeOrImg)) return 'iframe[src*="captcha" i], img[src*="captcha" i]'
    const inputs = Array.from(document.querySelectorAll('input'))
    for (const inp of inputs) {
      if (!isElementVisible(inp)) continue
      const meta = `${inp.name} ${inp.id} ${inp.placeholder}`.toLowerCase()
      if (meta.includes('captcha') || meta.includes('ক্যাপচা')) {
        return inp.id ? `#${inp.id}` : 'input'
      }
    }
  }
  if (type === 'otp') {
    const inputs = Array.from(document.querySelectorAll('input'))
    for (const inp of inputs) {
      if (!isElementVisible(inp)) continue
      const meta = `${inp.name} ${inp.id} ${inp.placeholder}`.toLowerCase()
      if (meta.includes('otp') || meta.includes('ওটিপি') || meta.includes('verification code')) {
        return inp.id ? `#${inp.id}` : 'input'
      }
    }
  }
  if (type === 'payment') {
    const text = (document.body?.innerText || '').toLowerCase()
    if (text.includes('ফি পরিশোধ') || text.includes('payment gateway')) {
      return 'body'
    }
  }
  return null
}

function isCheckpointVisible(
  type: 'login' | 'face_verification' | 'captcha' | 'otp' | 'payment' | 'review_submit'
): string | null {
  if (!fieldMap) return null
  const cp = fieldMap.checkpoints.find((c) => c.type === type)
  if (cp) {
    if (activeEnv === 'live') {
      const liveSel = cp.detect.liveSelector
      if (liveSel && !isTodoSelector(liveSel) && isElementVisible(document.querySelector(liveSel))) {
        return liveSel
      }
    } else {
      if (cp.detect.selector && isElementVisible(document.querySelector(cp.detect.selector))) return cp.detect.selector
      if (cp.detect.selectors) {
        for (const s of cp.detect.selectors) {
          if (isElementVisible(document.querySelector(s))) return s
        }
      }
    }
  }
  if (type === 'captcha' || type === 'otp' || type === 'payment') {
    return detectGenericCheckpoint(type)
  }
  return null
}

const fetchFileViaBackground: FetchFileBytesFn = async (url: string) => {
  const resp = (await chrome.runtime.sendMessage({
    type: 'FETCH_FILE',
    url,
  } satisfies RuntimeMessage)) as { ok?: boolean; base64?: string; mimeType?: string; error?: string }

  if (!resp?.ok || !resp.base64) {
    return { ok: false, error: resp?.error || 'Background file fetch failed' }
  }
  const binary = atob(resp.base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return { ok: true, bytes, mimeType: resp.mimeType }
}

async function loadProgress(runId: string): Promise<RunnerProgress> {
  try {
    const res = await chrome.storage.session.get(SESSION_PROGRESS_KEY)
    const saved = res[SESSION_PROGRESS_KEY] as RunnerProgress | undefined
    if (saved && saved.runId === runId) {
      return saved
    }
  } catch {
    // Ignore storage read failure
  }
  return {
    runId,
    completedSteps: [],
    fieldResults: {},
    announcedReview: false,
    announcedCaptcha: false,
    choices: {},
  }
}

async function saveProgress(progress: RunnerProgress): Promise<void> {
  try {
    await chrome.storage.session.set({ [SESSION_PROGRESS_KEY]: progress })
  } catch {
    // Ignore storage write failure
  }
}

function collectVisibleValidationErrors(): string[] {
  const selectors = [
    '[aria-invalid="true"]',
    '.error',
    '.is-invalid',
    '.has-error',
    '.text-danger',
    '.invalid-feedback',
  ]
  const msgs: string[] = []
  for (const sel of selectors) {
    const els = Array.from(document.querySelectorAll(sel))
    for (const el of els) {
      if (!isElementVisible(el)) continue
      const text = (el.textContent || el.getAttribute('aria-label') || '').trim()
      if (text && !msgs.includes(text)) {
        msgs.push(text)
      }
    }
  }
  return msgs.slice(0, 4)
}

function waitForDomChangeOrTick(ms = 500): Promise<void> {
  return new Promise((resolve) => {
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      observer.disconnect()
      clearTimeout(timer)
      resolve()
    }
    const observer = new MutationObserver(() => done())
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true, attributes: true })
    }
    const timer = setTimeout(done, ms)
  })
}

async function waitForUserAction(): Promise<{ type: 'resume' } | { type: 'choice'; fieldFrom: string; choice: string }> {
  return new Promise((resolve) => {
    activeAssistResolver = resolve
  })
}

async function waitForStepChange(previousStepId: string, timeoutMs = 5000): Promise<boolean> {
  if (!fieldMap) return false
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const nowStep = fieldMap.steps.find((s) => isStepActive(s))
    if (!nowStep || nowStep.id !== previousStepId) {
      return true
    }
    await waitForDomChangeOrTick(250)
  }
  return false
}

async function runAutofill() {
  if (isRunnerActive) return
  isRunnerActive = true
  try {
  const res = (await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PLAN' } satisfies RuntimeMessage)) as {
    ok?: boolean
    plan?: FillPlan
    state?: RunState
  }

  if (!res?.ok || !res.plan || !res.state) return

  const loadedMap = getMap(res.state.serviceSlug)
  if (!loadedMap) {
    await emitEvent(
      { type: 'ERROR_OCCURRED', messageBn: 'এই সেবার জন্য অটো-ফিল ম্যাপ পাওয়া যায়নি।' },
      {
        status: 'error',
        errorKind: 'runner_error',
        checkpointMessageBn: null,
      }
    )
    return
  }
  fieldMap = loadedMap

  activeEnv = res.state.envOverride ?? fieldMap.env
  const plan = res.plan
  const runId = res.state.runId || res.state.taskId || 'default-run'

  // Single-frame lock: only the first frame to claim this runId executes
  const claim = (await chrome.runtime.sendMessage({
    type: 'CLAIM_RUN',
    runId,
  } satisfies RuntimeMessage)) as { ok?: boolean }
  if (!claim?.ok) return

  const progress = await loadProgress(runId)
  const completedSteps = new Set<string>(progress.completedSteps)
  const fieldResults: Record<string, FieldResultEntry> = { ...progress.fieldResults }
  const choices: Record<string, string> = { ...progress.choices }
  let announcedReview = progress.announcedReview
  let announcedCaptcha = progress.announcedCaptcha

  const filesByKey: Record<string, FilePayload> = {}
  for (const f of plan.files || []) {
    filesByKey[f.key] = f
  }

  const totalFields = fieldMap.steps.reduce((acc, s) => acc + s.fields.length, 0)
  let lastProgressAt = Date.now()
  let lastCheckpointKey: string | null = null
  let animatedMsUsed = 0

  // Capture-phase submit guard: block any form submission triggered by an extension click
  const submitGuard = (e: SubmitEvent) => {
    const submitter = e.submitter
    const triggeredByExtension = wasRecentExtensionClick(500)
    const forbiddenSubmitter =
      submitter instanceof Element &&
      Boolean(isForbiddenElement(submitter, { stepIsFinal: true, neverClickSelectors: fieldMap?.neverClick }))
    if (triggeredByExtension && (forbiddenSubmitter || submitter === null)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      emitEvent({ type: 'BLOCKED_CLICK', reasonCode: 'submit_event_blocked' }).catch(() => {})
    }
  }
  document.addEventListener('submit', submitGuard, true)
  try {

  const syncProgress = async () => {
    await saveProgress({
      runId,
      completedSteps: Array.from(completedSteps),
      fieldResults,
      announcedReview,
      announcedCaptcha,
      choices,
    })
  }

  while (true) {
    if (Date.now() - lastProgressAt > INACTIVITY_TIMEOUT_MS) {
      clearHighlights()
      await emitEvent(
        { type: 'ERROR_OCCURRED', messageBn: 'দীর্ঘ সময় কোনো অগ্রগতি না হওয়ায় অটো-ফিল থামানো হয়েছে।' },
        {
          status: 'error',
          errorKind: 'runner_error',
          checkpointMessageBn: null,
        }
      )
      return
    }

    const stateCheck = (await chrome.runtime.sendMessage({ type: 'GET_STATE' } satisfies RuntimeMessage)) as {
      ok?: boolean
      state?: RunState
    }
    const currentState = stateCheck?.state
    const status = currentState?.status
    if (!status || status === 'stopped' || status === 'completed' || status === 'error') {
      clearHighlights()
      return
    }

    // 1. Check confirmation / tracking number
    const successSel = getSelectorForEnv(fieldMap.success.detectSelector, fieldMap.success.liveDetectSelector)
    if (!isTodoSelector(successSel)) {
      const successEl = document.querySelector(successSel)
      if (successEl && isElementVisible(successEl)) {
        const text = successEl.textContent || document.body.innerText
        const match = new RegExp(fieldMap.success.trackingRegex).exec(text)
        const trackingNumber = match ? match[0] : 'SAVED'
        clearHighlights()
        await emitEvent(
          { type: 'DONE_TRACKING', trackingNumber },
          {
            status: 'completed',
            trackingNumber,
            needsYou: null,
            checkpointMessageBn: null,
            stepLabelBn: 'আবেদন সম্পন্ন',
          }
        )
        return
      }
    }

    // 2. Check review & final submit (NEVER auto-click submit)
    const reviewSel = isCheckpointVisible('review_submit')
    if (reviewSel) {
      if (!announcedReview) {
        announcedReview = true
        lastProgressAt = Date.now()
        await syncProgress()
        highlightElement(reviewSel, '#006A4E')
        const filledCount = Object.values(fieldResults).filter((f) => f.status === 'filled').length
        await emitEvent(
          { type: 'NEEDS_REVIEW', filled: filledCount, total: totalFields },
          {
            status: 'needs_review',
            currentStepIndex: fieldMap.steps.length,
            stepLabelBn: 'পর্যালোচনা ও চূড়ান্ত জমা',
            needsYou: null,
            checkpointMessageBn: 'সব ঠিক থাকলে ফর্মের ‘জমা দিন’ বোতাম আপনি নিজে চাপুন।',
            filledCount,
            totalFieldCount: totalFields,
            fieldResults: { ...fieldResults },
          }
        )
      }
      await waitForDomChangeOrTick(500)
      continue
    }

    // 2b. Check pre-form / mid-form security checkpoints (NEVER touch login, password, OTP, face verification, payment)
    const hasPasswordInput = Array.from(document.querySelectorAll('input[type="password"]')).some((el) =>
      isElementVisible(el)
    )
    const bodyTextNow = document.body?.innerText || ''
    const isLoginScreen =
      Boolean(isCheckpointVisible('login')) ||
      hasPasswordInput ||
      window.location.pathname.toLowerCase().includes('/login')
    const isFaceScreen =
      Boolean(isCheckpointVisible('face_verification')) ||
      bodyTextNow.includes('NID Wallet') ||
      bodyTextNow.includes('ফেস ভেরিফিকেশন')
    const otpSelNow = isCheckpointVisible('otp')
    const paySelNow = isCheckpointVisible('payment')

    if (isLoginScreen || isFaceScreen) {
      const cpKey = isFaceScreen ? 'face' : 'login'
      if (lastCheckpointKey !== cpKey) {
        lastCheckpointKey = cpKey
        lastProgressAt = Date.now()
        await emitEvent(
          { type: isFaceScreen ? 'CHECKPOINT_FACE_VERIFICATION' : 'CHECKPOINT_LOGIN' },
          {
            status: 'waiting_login',
            needsYou: {
              kind: 'login',
              messageBn:
                'আপনার কাজ: নির্বাচন কমিশনের সাইটে লগইন করুন (এনআইডি, জন্ম তারিখ, পাসওয়ার্ড, ওটিপি ও ফেস ভেরিফিকেশন)। শেষ হলে আমি নিজেই চালিয়ে যাব।',
            },
            checkpointMessageBn:
              'আপনার কাজ: নির্বাচন কমিশনের সাইটে লগইন করুন (এনআইডি, জন্ম তারিখ, পাসওয়ার্ড, ওটিপি ও ফেস ভেরিফিকেশন)। শেষ হলে আমি নিজেই চালিয়ে যাব।',
          }
        )
      }
      await waitForDomChangeOrTick(500)
      continue
    }

    if (otpSelNow) {
      if (lastCheckpointKey !== 'otp') {
        lastCheckpointKey = 'otp'
        lastProgressAt = Date.now()
        await emitEvent(
          { type: 'CHECKPOINT_OTP' },
          {
            status: 'waiting_otp',
            needsYou: {
              kind: 'otp',
              messageBn: 'আপনার কাজ: ওটিপি কোড লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।',
            },
            checkpointMessageBn: 'আপনার কাজ: ওটিপি কোড লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।',
          }
        )
      }
      await waitForDomChangeOrTick(500)
      continue
    }

    if (paySelNow) {
      if (lastCheckpointKey !== 'payment') {
        lastCheckpointKey = 'payment'
        lastProgressAt = Date.now()
        highlightElement(paySelNow, '#C8102E')
        await emitEvent(
          { type: 'CHECKPOINT_PAYMENT' },
          {
            status: 'waiting_payment',
            needsYou: {
              kind: 'payment',
              messageBn: 'আপনার কাজ: নির্ধারিত ফি পরিশোধ করুন। সম্পন্ন হলে আমি নিজেই চালিয়ে যাব।',
            },
            checkpointMessageBn: 'আপনার কাজ: নির্ধারিত ফি পরিশোধ করুন। সম্পন্ন হলে আমি নিজেই চালিয়ে যাব।',
          }
        )
      }
      await waitForDomChangeOrTick(500)
      continue
    }

    lastCheckpointKey = null

    // 3. Find currently active step
    const activeStep = fieldMap.steps.find((s) => isStepActive(s))
    if (activeStep && !completedSteps.has(activeStep.id)) {
      lastProgressAt = Date.now()

      // Handle before_form navigation steps (e.g., logged-in dashboard -> correction form)
      if (activeStep.phase === 'before_form') {
        const clickSel = getSelectorForEnv(activeStep.clickSelector, activeStep.liveClickSelector)
        let targetEl: HTMLElement | null = null
        if (!isTodoSelector(clickSel)) {
          const found = document.querySelector(clickSel)
          if (found instanceof HTMLElement && isElementVisible(found)) {
            targetEl = found
          }
        }
        if (!targetEl && activeStep.clickTextIncludes) {
          const candidates = Array.from(document.querySelectorAll('a, button')).filter((el) => isElementVisible(el))
          const matchEl = candidates.find((el) =>
            (el.textContent || '').includes(activeStep.clickTextIncludes!)
          )
          if (matchEl instanceof HTMLElement) {
            targetEl = matchEl
          }
        }
        if (targetEl) {
          const clickRes = safeClick(targetEl, 'menu', {
            stepIsFinal: activeStep.final,
            neverClickSelectors: fieldMap.neverClick,
          })
          if (!clickRes.ok) {
            await emitEvent({ type: 'BLOCKED_CLICK', reasonCode: clickRes.reasonCode || 'blocked' })
          } else {
            completedSteps.add(activeStep.id)
            await syncProgress()
            await waitForStepChange(activeStep.id, 3000)
            continue
          }
        }
      }

      let stepHadUnresolved = false

      for (const field of activeStep.fields) {
        // Skip optional items not selected by the user
        if (field.optionalKey && Array.isArray(plan.selected) && !plan.selected.includes(field.optionalKey)) {
          continue
        }

        // Tick the "change this item" checkbox first if configured
        if (field.enableSelector) {
          const enableSel = getSelectorForEnv(field.enableSelector, field.liveEnableSelector)
          if (!isTodoSelector(enableSel)) {
            const chk = document.querySelector(enableSel)
            if (chk instanceof HTMLInputElement && chk.type === 'checkbox' && !chk.checked) {
              const tickRes = safeClick(chk, 'tick', { neverClickSelectors: fieldMap.neverClick })
              if (!tickRes.ok) {
                await emitEvent({ type: 'BLOCKED_CLICK', reasonCode: tickRes.reasonCode || 'blocked' })
              } else {
                await sleep(80)
              }
            }
          }
        }

        // Skip already-filled fields when resuming after reload
        if (fieldResults[field.from]?.status === 'filled') {
          continue
        }

        const selector = getSelectorForEnv(field.selector, field.liveSelector)
        const valueToFill = choices[field.from] ?? plan.values[field.from]

        // On live sites where liveSelector is still TODO_SELECTOR, try visible-label matching first
        if (activeEnv === 'live' && isTodoSelector(selector)) {
          const allControls = Array.from(document.querySelectorAll('input, select, textarea')).filter((el) =>
            isElementVisible(el)
          )
          let matchedAny = false
          for (const ctrl of allControls) {
            const lbl = getVisibleControlLabel(ctrl)
            const resolved = resolveLiveValueForLabel(lbl, plan.values)
            if (!resolved || resolved.value === undefined || resolved.value === null || String(resolved.value).trim() === '') {
              continue
            }
            if (fieldResults[resolved.key]?.status === 'filled') continue
            const tag = ctrl.tagName.toLowerCase()
            const ctrlType = (ctrl.getAttribute('type') || tag).toLowerCase()
            const ctrlSel = ctrl.id ? `#${ctrl.id}` : ctrl.getAttribute('name') ? `${tag}[name="${ctrl.getAttribute('name')}"]` : ''
            if (!ctrlSel) continue

            const fillType =
              tag === 'select'
                ? 'select'
                : ctrlType === 'date' || normalizeMatchText(lbl).includes('তারিখ')
                  ? 'date'
                  : tag === 'textarea'
                    ? 'textarea'
                    : 'text'
            const liveRes = await fillField(
              { from: resolved.key, selector: ctrlSel, type: fillType, labelBn: lbl },
              resolved.value,
              filesByKey,
              'live',
              { fetchFileBytes: fetchFileViaBackground }
            )
            if (liveRes.ok) {
              matchedAny = true
              fieldResults[resolved.key] = {
                status: 'filled',
                labelBn: lbl || field.labelBn,
                selector: ctrlSel,
                step: activeStep.id,
              }
            }
          }
          if (matchedAny) {
            await syncProgress()
          }
        }

        await emitEvent(
          { type: 'FILLING_FIELD', labelBn: field.labelBn, labelEn: field.labelEn },
          {
            status: 'filling',
            currentStepIndex: activeStep.stepNumber,
            stepLabelBn: activeStep.titleBn,
            needsYou: null,
            checkpointMessageBn: null,
          }
        )

        const startedAt = Date.now()
        const canAnimate =
          currentState?.demoSpeed !== false &&
          !prefersReducedMotion() &&
          animatedMsUsed < 25000 &&
          !isTodoSelector(selector)
        if (canAnimate) {
          const targetEl = document.querySelector(selector)
          if (targetEl instanceof HTMLElement && isElementVisible(targetEl)) {
            const animStart = Date.now()
            await glideCursorTo(targetEl, field.labelBn, false)
            if (
              (field.type === 'text' || field.type === 'textarea') &&
              (targetEl instanceof HTMLInputElement || targetEl instanceof HTMLTextAreaElement) &&
              typeof valueToFill === 'string' &&
              valueToFill.length > 0 &&
              valueToFill.length <= 30 &&
              !targetEl.readOnly
            ) {
              await typeDemoText(targetEl, valueToFill, 18)
            }
            animatedMsUsed += Date.now() - animStart
          }
        }
        const result = await fillField(
          {
            from: field.from,
            selector,
            type: field.type,
            labelBn: field.labelBn,
            labelEn: field.labelEn,
            format: field.format,
            valueMap: field.valueMap,
          },
          valueToFill,
          filesByKey,
          activeEnv,
          { fetchFileBytes: fetchFileViaBackground }
        )
        const durationMs = Date.now() - startedAt

        let stepHadError = false
        if (result.ok) {
          fieldResults[field.from] = {
            status: 'filled',
            labelBn: field.labelBn,
            selector,
            durationMs,
            step: activeStep.id,
          }
        } else if (result.status === 'skipped_missing') {
          stepHadUnresolved = true
          fieldResults[field.from] = {
            status: 'skipped_missing',
            labelBn: field.labelBn,
            selector,
            durationMs,
            step: activeStep.id,
          }
          await emitEvent(
            { type: 'FIELD_MISSING', labelBn: field.labelBn, labelEn: field.labelEn },
            { fieldResults: { ...fieldResults } }
          )
        } else if (result.status === 'skipped_unmapped') {
          stepHadUnresolved = true
          fieldResults[field.from] = {
            status: 'unmapped',
            labelBn: field.labelBn,
            selector,
            durationMs,
            step: activeStep.id,
          }
          await emitEvent(
            { type: 'FIELD_UNMAPPED', labelBn: field.labelBn, labelEn: field.labelEn },
            { fieldResults: { ...fieldResults } }
          )
        } else if (result.reasonCode === 'option_ambiguous' && result.candidates?.length) {
          fieldResults[field.from] = {
            status: 'ambiguous',
            labelBn: field.labelBn,
            selector,
            reasonCode: result.reasonCode,
            durationMs,
            step: activeStep.id,
          }
          highlightElement(selector, '#C8102E')
          await emitEvent(
            { type: 'FIELD_MISSING', labelBn: field.labelBn, labelEn: field.labelEn },
            {
              status: 'waiting_captcha',
              needsYou: {
                kind: 'choice',
                fieldFrom: field.from,
                messageBn: `আপনার কাজ: "${field.labelBn}" ঘরটির জন্য নিচের সঠিক বিকল্পটি বেছে নিন।`,
                candidates: result.candidates,
              },
              fieldResults: { ...fieldResults },
            }
          )
          const resolution = await waitForUserAction()
          clearHighlights()
          if (resolution.type === 'choice' && resolution.fieldFrom === field.from) {
            choices[field.from] = resolution.choice
            const retry = await fillField(
              {
                from: field.from,
                selector,
                type: field.type,
                labelBn: field.labelBn,
                labelEn: field.labelEn,
                format: field.format,
                valueMap: field.valueMap,
              },
              resolution.choice,
              filesByKey,
              activeEnv,
              { fetchFileBytes: fetchFileViaBackground, forceRefill: true }
            )
            if (retry.ok) {
              fieldResults[field.from] = {
                status: 'filled',
                labelBn: field.labelBn,
                selector,
                step: activeStep.id,
              }
            } else {
              stepHadUnresolved = true
              fieldResults[field.from] = {
                status: 'failed',
                labelBn: field.labelBn,
                selector,
                reasonCode: retry.reasonCode,
                step: activeStep.id,
              }
            }
          }
        } else {
          // Error (e.g. readonly date picker, not_filled_after_set, element_not_found, file_rejected)
          const mappedStatus =
            result.reasonCode === 'element_not_found' ? 'not_found' : 'failed'
          fieldResults[field.from] = {
            status: mappedStatus,
            labelBn: field.labelBn,
            selector,
            reasonCode: result.reasonCode,
            durationMs,
            step: activeStep.id,
          }

          if (valueToFill !== undefined && valueToFill !== null && String(valueToFill).trim() !== '') {
            // Assist mode: highlight field, show value in panel with Copy, wait for user to continue
            highlightElement(selector, '#C8102E')
            await emitEvent(
              { type: 'FIELD_MISSING', labelBn: field.labelBn, labelEn: field.labelEn },
              {
                status: 'waiting_captcha',
                needsYou: {
                  kind: 'field',
                  fieldFrom: field.from,
                  messageBn: `আপনার কাজ: "${field.labelBn}" ঘরটি নিজে পূরণ করে "চালিয়ে যান" চাপুন।`,
                  value: String(valueToFill),
                },
                fieldResults: { ...fieldResults },
              }
            )
            await waitForUserAction()
            clearHighlights()
            fieldResults[field.from] = {
              status: 'filled',
              labelBn: field.labelBn,
              selector,
              step: activeStep.id,
            }
          } else {
            stepHadUnresolved = true
          }
        }

        await syncProgress()
        await sleep(100)
      }

      const filledCount = Object.values(fieldResults).filter((f) => f.status === 'filled').length
      const stepFilled = activeStep.fields.filter((f) => fieldResults[f.from]?.status === 'filled').length

      // Check if CAPTCHA/OTP/Payment is on this step (e.g., Step 4)
      const captchaSel = isCheckpointVisible('captcha')
      if (captchaSel && !announcedCaptcha) {
        announcedCaptcha = true
        await syncProgress()
        highlightElement(captchaSel, '#C8102E')
        await emitEvent(
          { type: 'CHECKPOINT_CAPTCHA' },
          {
            status: 'waiting_captcha',
            needsYou: {
              kind: 'captcha',
              messageBn: 'আপনার কাজ: ক্যাপচা লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।',
            },
            checkpointMessageBn: 'আপনার কাজ: ক্যাপচা লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।',
            filledCount,
            totalFieldCount: totalFields,
            fieldResults: { ...fieldResults },
          }
        )
        await waitForDomChangeOrTick(500)
        continue
      }

      if (stepHadUnresolved) {
        await emitEvent(
          { type: 'STEP_DONE', stepNumber: activeStep.stepNumber, filled: stepFilled, total: activeStep.fields.length },
          {
            status: 'waiting_captcha',
            needsYou: {
              kind: 'field',
              messageBn: 'এই ধাপের বাকি ঘরগুলো আপনি পূরণ করুন, তারপর "চালিয়ে যান" চাপুন।',
            },
            filledCount,
            totalFieldCount: totalFields,
            fieldResults: { ...fieldResults },
          }
        )
        await waitForUserAction()
      }

      completedSteps.add(activeStep.id)
      await syncProgress()
      await emitEvent(
        {
          type: 'STEP_DONE',
          stepNumber: activeStep.stepNumber,
          filled: stepFilled,
          total: activeStep.fields.length,
        },
        {
          filledCount,
          totalFieldCount: totalFields,
          fieldResults: { ...fieldResults },
        }
      )

      // Advance to next step ONLY if not in dry-run, autoNext is ON, and step is not final
      const autoNextEnabled = currentState?.autoNext !== false
      if (activeStep.next && !activeStep.final && !currentState?.dryRun) {
        const nextSel = getSelectorForEnv(activeStep.next.selector, activeStep.next.liveSelector)
        if (!isTodoSelector(nextSel)) {
          const nextBtn = document.querySelector(nextSel)
          if (nextBtn instanceof HTMLElement) {
            if (!activeStep.next.autoClick || !autoNextEnabled) {
              highlightElement(nextSel, '#006A4E')
            } else {
              const nextRes = safeClick(nextBtn, 'next', {
                stepIsFinal: activeStep.final,
                stepRequiredComplete: !stepHadUnresolved,
                isMarkedNext: true,
                neverClickSelectors: fieldMap.neverClick,
              })
              if (!nextRes.ok) {
                await emitEvent({ type: 'BLOCKED_CLICK', reasonCode: nextRes.reasonCode || 'blocked' })
                highlightElement(nextSel, '#006A4E')
              } else {
                const advanced = await waitForStepChange(activeStep.id, 5000)
                if (!advanced) {
                  const validationErrors = collectVisibleValidationErrors()
                  const errMsg = validationErrors.length
                    ? `পরবর্তী ধাপে যাওয়া যায়নি: ${validationErrors.join(', ')}`
                    : 'পরবর্তী ধাপে যাওয়া যায়নি। ফর্মের ত্রুটি ঠিক করে "চালিয়ে যান" চাপুন।'
                  await emitEvent(
                    { type: 'ERROR_OCCURRED', messageBn: errMsg },
                    {
                      status: 'waiting_captcha',
                      needsYou: {
                        kind: 'next_failed',
                        messageBn: errMsg,
                      },
                    }
                  )
                  await waitForUserAction()
                }
              }
            }
          }
        }
      }
    }

    await waitForDomChangeOrTick(500)
  }
  } finally {
    document.removeEventListener('submit', submitGuard, true)
  }
  } finally {
    removeAiCursor()
    if (!isEmbedded) removeOverlay()
    isRunnerActive = false
  }
}

chrome.runtime.onMessage.addListener((msg: RuntimeMessage, _sender, sendResponse) => {
  if (msg.type === 'RUN_ON_CURRENT_TAB') {
    runAutofill().catch(() => {})
  } else if (msg.type === 'CAPTURE_PAGE_SNAPSHOT') {
    const snapshot = buildPageSnapshot(document, window.location.href, snapshotRefMap)
    sendResponse({ ok: true, snapshot })
    return true
  } else if (msg.type === 'HIGHLIGHT_REF') {
    const target = resolveSnapshotRefElement(msg.ref, snapshotRefMap)
    if (!target || !(target instanceof HTMLElement)) {
      sendResponse({ ok: false, error: 'Unknown element ref' })
      return true
    }
    clearHighlights()
    target.dataset.dishariPrevOutline = target.style.outline
    target.dataset.dishariPrevShadow = target.style.boxShadow
    target.style.outline = '3px solid #C8102E'
    target.style.boxShadow = '0 0 0 4px rgba(200,16,46,0.22)'
    highlightedElements.push(target)
    try {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch {
      target.scrollIntoView()
    }
    glideCursorTo(target, 'এখানে দেখুন', prefersReducedMotion()).catch(() => {})
    sendResponse({ ok: true })
    return true
  } else if (msg.type === 'FILL_BOARD_RESULT_FORM') {
    try {
      const { examType, examYear, board, roll, registration } = msg.fields
      const setVal = (selectors: string[], val: string) => {
        if (!val) return
        for (const sel of selectors) {
          const el = document.querySelector(sel) as HTMLInputElement | HTMLSelectElement | null
          if (!el) continue
          if (el.tagName.toLowerCase() === 'select') {
            const selEl = el as HTMLSelectElement
            const lower = val.trim().toLowerCase()
            const opt = Array.from(selEl.options).find(
              (o) => o.value.toLowerCase() === lower || o.text.trim().toLowerCase().includes(lower)
            )
            if (opt) {
              selEl.value = opt.value
              selEl.dispatchEvent(new Event('change', { bubbles: true }))
            }
          } else {
            el.value = val
            el.dispatchEvent(new Event('input', { bubbles: true }))
            el.dispatchEvent(new Event('change', { bubbles: true }))
          }
          break
        }
      }

      setVal(['#exam', 'select[name="exam"]'], examType)
      setVal(['#year', 'select[name="year"]'], examYear)
      setVal(['#board', 'select[name="board"]'], board)
      setVal(['#roll', 'input[name="roll"]'], roll)
      setVal(['#reg', 'input[name="reg"]'], registration)

      // Pause and highlight the CAPTCHA field — never solve or submit
      clearHighlights()
      const captchaEl = document.querySelector('#value_s, input[name="value_s"], input[name*="captcha" i]') as HTMLElement | null
      if (captchaEl) {
        captchaEl.dataset.dishariPrevOutline = captchaEl.style.outline
        captchaEl.dataset.dishariPrevShadow = captchaEl.style.boxShadow
        captchaEl.style.outline = '3px solid #C8102E'
        captchaEl.style.boxShadow = '0 0 0 4px rgba(200,16,46,0.22)'
        highlightedElements.push(captchaEl)
        captchaEl.focus()
        glideCursorTo(captchaEl, 'ক্যাপচা লিখুন', prefersReducedMotion()).catch(() => {})
      }
      sendResponse({ ok: true })
    } catch {
      sendResponse({ ok: false, error: 'Failed to fill board result form' })
    }
    return true
  } else if (msg.type === 'HIGHLIGHT_FIELD' && msg.selector) {
    clearHighlights()
    highlightElement(msg.selector, '#C8102E')
  } else if (msg.type === 'RESUME_RUN' && activeAssistResolver) {
    const resolver = activeAssistResolver
    activeAssistResolver = null
    resolver({ type: 'resume' })
  } else if (msg.type === 'RESOLVE_CHOICE' && activeAssistResolver) {
    const resolver = activeAssistResolver
    activeAssistResolver = null
    resolver({ type: 'choice', fieldFrom: msg.fieldFrom, choice: msg.choice })
  }
})

function checkBoardResultPage() {
  if (!window.location.hostname.includes('educationboardresults.gov.bd')) return
  const bodyText = document.body?.innerText || ''
  if (/GPA|Grade Sheet|Subject Wise Grade/i.test(bodyText) && document.querySelector('table')) {
    chrome.runtime
      .sendMessage({
        type: 'BOARD_RESULT_DETECTED',
        html: document.documentElement.outerHTML,
        url: window.location.href,
      } satisfies RuntimeMessage)
      .catch(() => {})
  }
}

if (typeof window !== 'undefined') {
  checkBoardResultPage()
}

chrome.runtime.sendMessage(
  { type: 'RUNNER_READY', url: window.location.href, embedded: isEmbedded } satisfies RuntimeMessage,
  () => {
    runAutofill().catch(() => {})
  }
)

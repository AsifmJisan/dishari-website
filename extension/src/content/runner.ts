import birthRegMapRaw from '../maps/birth-registration.json'
import { FormFieldMapSchema, type FormStep } from '../maps/schema'
import { fillField, isTodoSelector, type FilePayload } from '../lib/fieldFill'
import { narrateEvent, type NarrationEvent } from '../lib/narration'
import type { FillPlan, RunState, RuntimeMessage } from '../types/messages'

const fieldMap = FormFieldMapSchema.parse(birthRegMapRaw)

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getSelectorForEnv(mockSel?: string, liveSel?: string): string {
  return fieldMap.env === 'live' ? (liveSel ?? 'TODO_SELECTOR') : (mockSel ?? 'TODO_SELECTOR')
}

function highlightElement(selector: string, color = '#f59e0b'): void {
  if (isTodoSelector(selector)) return
  const el = document.querySelector(selector)
  if (el instanceof HTMLElement) {
    el.style.outline = `3px solid ${color}`
    el.style.outlineOffset = '3px'
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}

async function emitEvent(
  event: NarrationEvent,
  patch?: Extract<RuntimeMessage, { type: 'RUNNER_LOG_EVENT' }>['patch']
): Promise<void> {
  const entry = narrateEvent(event)
  await chrome.runtime.sendMessage({
    type: 'RUNNER_LOG_EVENT',
    entry,
    patch,
  } satisfies RuntimeMessage)
}

function isStepActive(step: FormStep): boolean {
  const sel = getSelectorForEnv(step.detect.selector, step.detect.liveSelector)
  if (!isTodoSelector(sel)) {
    return Boolean(document.querySelector(sel))
  }
  if (step.detect.urlIncludes && window.location.href.includes(step.detect.urlIncludes)) {
    return true
  }
  if (step.detect.textIncludes && document.body.innerText.includes(step.detect.textIncludes)) {
    return true
  }
  return false
}

function isElementVisible(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const style = window.getComputedStyle(el)
  return style.display !== 'none' && style.visibility !== 'hidden'
}

function isCheckpointVisible(type: 'captcha' | 'otp' | 'payment' | 'review_submit'): string | null {
  const cp = fieldMap.checkpoints.find((c) => c.type === type)
  if (!cp) return null
  if (fieldMap.env === 'live') {
    const liveSel = cp.detect.liveSelector
    if (liveSel && !isTodoSelector(liveSel) && isElementVisible(document.querySelector(liveSel))) return liveSel
    return null
  }
  if (cp.detect.selector && isElementVisible(document.querySelector(cp.detect.selector))) return cp.detect.selector
  if (cp.detect.selectors) {
    for (const s of cp.detect.selectors) {
      if (isElementVisible(document.querySelector(s))) return s
    }
  }
  return null
}

async function runAutofill() {
  const res = (await chrome.runtime.sendMessage({ type: 'GET_ACTIVE_PLAN' } satisfies RuntimeMessage)) as {
    ok?: boolean
    plan?: FillPlan
    state?: RunState
  }

  if (!res?.ok || !res.plan) return

  const plan = res.plan
  const filesByKey: Record<string, FilePayload> = {}
  for (const f of plan.files || []) {
    filesByKey[f.key] = f
  }

  const completedSteps = new Set<string>()
  let announcedReview = false
  let announcedCaptcha = false
  let totalFilled = 0
  const totalFields = fieldMap.steps.reduce((acc, s) => acc + s.fields.length, 0)

  // Poll loop watches step transitions and user-completed checkpoints safely
  for (let tick = 0; tick < 600; tick++) {
    const stateCheck = (await chrome.runtime.sendMessage({ type: 'GET_STATE' } satisfies RuntimeMessage)) as {
      ok?: boolean
      state?: RunState
    }
    const status = stateCheck?.state?.status
    if (!status || status === 'stopped' || status === 'completed' || status === 'error') {
      return
    }

    // 1. Check confirmation / tracking number
    const successSel = getSelectorForEnv(fieldMap.success.detectSelector, fieldMap.success.liveDetectSelector)
    if (!isTodoSelector(successSel)) {
      const successEl = document.querySelector(successSel)
      if (successEl) {
        const text = successEl.textContent || document.body.innerText
        const match = new RegExp(fieldMap.success.trackingRegex).exec(text)
        const trackingNumber = match ? match[0] : 'SAVED'
        await emitEvent(
          { type: 'DONE_TRACKING', trackingNumber },
          {
            status: 'completed',
            trackingNumber,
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
        highlightElement(reviewSel, '#10b981')
        await emitEvent(
          { type: 'NEEDS_REVIEW', filled: totalFilled, total: totalFields },
          {
            status: 'needs_review',
            currentStepIndex: fieldMap.steps.length,
            stepLabelBn: 'পর্যালোচনা ও চূড়ান্ত জমা',
            checkpointMessageBn: "সব তথ্য যাচাই করে নিজে 'আবেদন জমা দিন' বাটনে চাপ দিন।",
          }
        )
      }
      await sleep(700)
      continue
    }

    // 3. Find currently active step
    const activeStep = fieldMap.steps.find((s) => isStepActive(s))
    if (activeStep && !completedSteps.has(activeStep.id)) {
      let stepFilled = 0
      for (const field of activeStep.fields) {
        const selector = getSelectorForEnv(field.selector, field.liveSelector)
        if (isTodoSelector(selector) && fieldMap.env === 'live') {
          await emitEvent({
            type: 'FIELD_UNMAPPED',
            labelBn: field.labelBn,
            labelEn: field.labelEn,
          })
          continue
        }

        await emitEvent(
          { type: 'FILLING_FIELD', labelBn: field.labelBn, labelEn: field.labelEn },
          {
            status: 'filling',
            currentStepIndex: activeStep.stepNumber,
            stepLabelBn: activeStep.titleBn,
            checkpointMessageBn: null,
          }
        )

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
          plan.values[field.from],
          filesByKey,
          fieldMap.env
        )

        let stepHadError = false
        if (result.ok) {
          stepFilled += 1
          totalFilled += 1
        } else if (result.status === 'skipped_missing') {
          await emitEvent({
            type: 'FIELD_MISSING',
            labelBn: field.labelBn,
            labelEn: field.labelEn,
          })
        } else if (result.status === 'skipped_unmapped') {
          await emitEvent({
            type: 'FIELD_UNMAPPED',
            labelBn: field.labelBn,
            labelEn: field.labelEn,
          })
        } else if (result.status === 'error') {
          stepHadError = true
          await new Promise<void>((resolve) => {
            chrome.runtime.sendMessage(
              {
                type: 'RUNNER_LOG_EVENT',
                entry: {
                  event: 'FIELD_ERROR',
                  messageBn: `${field.labelBn} পূরণ ব্যর্থ হয়েছে (${result.reason || 'অজানা ত্রুটি'})। অনুগ্রহ করে নিজে যাচাই করুন।`,
                  messageEn: `Failed to fill ${field.labelEn}: ${result.reason || 'unknown error'}. Please verify manually.`,
                  level: 'error',
                },
                patch: { status: 'error' },
              } satisfies RuntimeMessage,
              () => resolve()
            )
          })
        }
        await sleep(140)
        if (stepHadError) {
          return
        }
      }

      completedSteps.add(activeStep.id)
      await emitEvent(
        {
          type: 'STEP_DONE',
          stepNumber: activeStep.stepNumber,
          filled: stepFilled,
          total: activeStep.fields.length,
        },
        {
          filledCount: totalFilled,
          totalFieldCount: totalFields,
        }
      )

      // Always pause for human-controlled OTP, payment, or CAPTCHA checkpoints
      const otpSel = isCheckpointVisible('otp')
      if (otpSel) {
        highlightElement(otpSel, '#f59e0b')
        await emitEvent(
          { type: 'CHECKPOINT_OTP' },
          {
            status: 'waiting_otp',
            checkpointMessageBn: 'আপনার মোবাইলে আসা ওটিপি (OTP) নিজে লিখুন।',
          }
        )
        await sleep(700)
        continue
      }

      const paymentSel = isCheckpointVisible('payment')
      if (paymentSel) {
        highlightElement(paymentSel, '#f59e0b')
        await emitEvent(
          { type: 'CHECKPOINT_PAYMENT' },
          {
            status: 'waiting_payment',
            checkpointMessageBn: 'সরকারি ফি নিজে পরিশোধ করুন।',
          }
        )
        await sleep(700)
        continue
      }

      const captchaSel = isCheckpointVisible('captcha')
      if (captchaSel && !announcedCaptcha) {
        announcedCaptcha = true
        highlightElement(captchaSel, '#f59e0b')
        await emitEvent(
          { type: 'CHECKPOINT_CAPTCHA' },
          {
            status: 'waiting_captcha',
            checkpointMessageBn: 'এবার ক্যাপচা কোড লিখে নিজে পরবর্তী ধাপে যান।',
          }
        )
        await sleep(700)
        continue
      }

      // Advance to next step if configured
      if (activeStep.next?.autoClick) {
        const nextSel = getSelectorForEnv(activeStep.next.selector, activeStep.next.liveSelector)
        if (!isTodoSelector(nextSel)) {
          const nextBtn = document.querySelector(nextSel)
          if (nextBtn instanceof HTMLElement) {
            nextBtn.click()
            await sleep(400)
          }
        }
      }
    }

    await sleep(600)
  }
}

chrome.runtime.sendMessage({ type: 'RUNNER_READY', url: window.location.href } satisfies RuntimeMessage, () => {
  void chrome.runtime.lastError
  runAutofill().catch((err) => {
    console.error('[Dishari Runner]', err instanceof Error ? err.message : 'Runner error')
  })
})

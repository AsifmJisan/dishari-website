import { getMap } from '../maps'
import type { ErrorKind, FieldResultEntry, NeedsYouInfo, RunState, TimelineEntry } from '../types/messages'

export type PanelScreen = 'idle' | 'running' | 'needs_you' | 'review' | 'done' | 'stopped_error'

export interface StepSummary {
  id: string
  stepNumber: number
  titleBn: string
  fieldCount: number
  status: 'done' | 'active' | 'pending'
}

export interface PanelViewModel {
  screen: PanelScreen
  stepIndex: number
  totalSteps: number
  stepLabelBn: string
  steps: StepSummary[]
  lastActionBn: string
  filledCount: number
  unfilledCount: number
  totalFieldCount: number
  progressPercent: number
  needsYou: NeedsYouInfo | null
  errorMessageBn: string
  errorKind: ErrorKind | null
  trackingNumber: string | null
  fieldResults: Array<{ key: string } & FieldResultEntry>
  filledFields: Array<{ key: string } & FieldResultEntry>
  attentionFields: Array<{ key: string } & FieldResultEntry>
  timeline: TimelineEntry[]
  dryRun: boolean
}

function getMapSteps(serviceSlug?: string | null) {
  const map = getMap(serviceSlug)
  if (!map) return []
  return map.steps.map((s) => ({
    id: s.id,
    stepNumber: s.stepNumber,
    titleBn: s.titleBn,
    fieldCount: s.fields.length,
  }))
}

export function getStoppedErrorMessage(state: RunState): string {
  if (state.status === 'stopped') {
    return 'অটো-ফিল থামানো হয়েছে। দিশারী থেকে আবার শুরু করুন।'
  }
  switch (state.errorKind) {
    case 'session_expired':
      return 'সেশনের মেয়াদ শেষ। দিশারী থেকে আবার শুরু করুন।'
    case 'tab_closed':
      return 'সরকারি ফর্মের ট্যাবটি বন্ধ হয়ে গেছে। দিশারী থেকে আবার শুরু করুন।'
    case 'runner_error':
    default:
      return 'ফর্ম পূরণে সমস্যা হয়েছে। দিশারী থেকে আবার শুরু করুন।'
  }
}

export function selectPanelView(state: RunState | null): PanelViewModel {
  const mapSteps = getMapSteps(state?.serviceSlug)
  const defaultSteps: StepSummary[] = mapSteps.map((s) => ({ ...s, status: 'pending' }))

  if (!state || state.status === 'idle') {
    return {
      screen: 'idle',
      stepIndex: 0,
      totalSteps: mapSteps.length || 0,
      stepLabelBn: 'প্রস্তুত',
      steps: defaultSteps,
      lastActionBn: '',
      filledCount: 0,
      unfilledCount: 0,
      totalFieldCount: 0,
      progressPercent: 0,
      needsYou: null,
      errorMessageBn: '',
      errorKind: null,
      trackingNumber: null,
      fieldResults: [],
      filledFields: [],
      attentionFields: [],
      timeline: [],
      dryRun: Boolean(state?.dryRun),
    }
  }

  let screen: PanelScreen = 'idle'
  if (state.status === 'starting' || state.status === 'filling') {
    screen = 'running'
  } else if (
    state.status === 'waiting_login' ||
    state.status === 'waiting_captcha' ||
    state.status === 'waiting_otp' ||
    state.status === 'waiting_payment'
  ) {
    screen = 'needs_you'
  } else if (state.status === 'needs_review') {
    screen = 'review'
  } else if (state.status === 'completed') {
    screen = 'done'
  } else if (state.status === 'stopped' || state.status === 'error') {
    screen = 'stopped_error'
  }

  const entries = Object.entries(state.fieldResults || {}).map(([key, entry]) => ({
    key,
    ...entry,
  }))
  const filledFields = entries.filter((e) => e.status === 'filled')
  const attentionFields = entries.filter((e) => e.status !== 'filled')
  const filledCount = entries.length > 0 ? filledFields.length : state.filledCount
  const totalFieldCount = Math.max(state.totalFieldCount, entries.length, filledCount)
  const unfilledCount = Math.max(0, totalFieldCount - filledCount)
  const progressPercent =
    totalFieldCount > 0 ? Math.min(100, Math.round((filledCount / totalFieldCount) * 100)) : 0

  const currentStep = mapSteps.find((s) => s.stepNumber === state.currentStepIndex)
  const steps: StepSummary[] = mapSteps.map((s) => ({
    ...s,
    status:
      screen === 'done' || screen === 'review' || s.stepNumber < state.currentStepIndex
        ? 'done'
        : s.stepNumber === state.currentStepIndex
          ? 'active'
          : 'pending',
  }))

  const defaultNeedsYou: NeedsYouInfo | null =
    screen === 'needs_you'
      ? state.needsYou ?? {
          kind:
            state.status === 'waiting_login'
              ? 'login'
              : state.status === 'waiting_otp'
                ? 'otp'
                : state.status === 'waiting_payment'
                  ? 'payment'
                  : 'captcha',
          messageBn:
            state.checkpointMessageBn ||
            (state.status === 'waiting_login'
              ? 'আপনার কাজ: নির্বাচন কমিশনের সাইটে লগইন করুন (এনআইডি, জন্ম তারিখ, পাসওয়ার্ড, ওটিপি ও ফেস ভেরিফিকেশন)। শেষ হলে আমি নিজেই চালিয়ে যাব।'
              : state.status === 'waiting_otp'
                ? 'আপনার কাজ: ওটিপি কোড লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।'
                : state.status === 'waiting_payment'
                  ? 'আপনার কাজ: নির্ধারিত ফি পরিশোধ করুন। সম্পন্ন হলে আমি নিজেই চালিয়ে যাব।'
                  : 'আপনার কাজ: ক্যাপচা লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।'),
        }
      : null

  return {
    screen,
    stepIndex: state.currentStepIndex,
    totalSteps: mapSteps.length || state.totalSteps || 0,
    stepLabelBn: currentStep?.titleBn || state.stepLabelBn,
    steps,
    lastActionBn: state.lastActionBn || currentStep?.titleBn || state.stepLabelBn,
    filledCount,
    unfilledCount,
    totalFieldCount,
    progressPercent,
    needsYou: defaultNeedsYou,
    errorMessageBn: screen === 'stopped_error' ? getStoppedErrorMessage(state) : '',
    errorKind: state.errorKind ?? null,
    trackingNumber: state.trackingNumber,
    fieldResults: entries,
    filledFields,
    attentionFields,
    timeline: (state.timeline || []).slice(-50),
    dryRun: Boolean(state.dryRun),
  }
}

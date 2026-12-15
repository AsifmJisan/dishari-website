import type { FilePayload } from '../lib/fieldFill'

export type RunStatus =
  | 'idle'
  | 'starting'
  | 'filling'
  | 'waiting_login'
  | 'waiting_captcha'
  | 'waiting_otp'
  | 'waiting_payment'
  | 'needs_review'
  | 'completed'
  | 'stopped'
  | 'error'

export type ErrorKind = 'tab_closed' | 'session_expired' | 'runner_error'

export type NeedsYouKind = 'login' | 'captcha' | 'otp' | 'payment' | 'field' | 'choice' | 'next_failed'

export interface NeedsYouInfo {
  kind: NeedsYouKind
  messageBn: string
  fieldFrom?: string
  candidates?: string[]
  value?: string
}

export type FieldResultStatus =
  | 'filled'
  | 'skipped_missing'
  | 'unmapped'
  | 'not_found'
  | 'ambiguous'
  | 'failed'

export interface FieldResultEntry {
  status: FieldResultStatus
  labelBn: string
  reasonCode?: string
  selector?: string
  durationMs?: number
  step?: string
}

export interface TimelineEntry {
  id: string
  timestamp: string
  event: string
  messageBn: string
  messageEn: string
  level: 'info' | 'success' | 'warning' | 'error'
}

export interface RunState {
  runId?: string | null
  mode?: 'embedded' | 'tab'
  claimedFrameId?: number | null
  status: RunStatus
  serviceSlug: string | null
  taskId: string | null
  currentStepIndex: number
  totalSteps: number
  stepLabelBn: string
  lastActionBn?: string | null
  checkpointMessageBn: string | null
  needsYou?: NeedsYouInfo | null
  errorKind?: ErrorKind | null
  trackingNumber: string | null
  filledCount: number
  totalFieldCount: number
  fieldResults: Record<string, FieldResultEntry>
  dryRun?: boolean
  autoNext?: boolean
  demoSpeed?: boolean
  envOverride?: 'mock' | 'live'
  timeline: TimelineEntry[]
}

export interface FillPlan {
  values: Record<string, unknown>
  selected?: string[]
  files: FilePayload[]
  missing?: Array<{ field: string; labelBn: string; labelEn: string; hint?: string }>
  coverage?: { filled: number; total: number }
}

export interface StartFillPayload {
  serviceSlug: string
  taskId: string
  fillToken: string
  apiBaseUrl?: string
  plan?: FillPlan
  mockHard?: boolean
  mode?: 'embedded' | 'tab'
  preserveProgress?: boolean
}

export interface DumpedFieldInfo {
  tag: string
  type: string
  id: string
  name: string
  label: string
  selector: string
  required?: boolean
  maxlength?: number | null
  pattern?: string | null
  readonly?: boolean
  visible?: boolean
  stepHeading?: string
  frame?: string
  options?: Array<{ value: string; text: string }>
}

export type RuntimeMessage =
  | { type: 'START_FILL'; payload: StartFillPayload }
  | { type: 'START_DEMO_FILL'; dryRun?: boolean }
  | { type: 'FILL_CURRENT_TAB' }
  | { type: 'RUN_ON_CURRENT_TAB' }
  | { type: 'GET_STATE' }
  | { type: 'STOP_RUN' }
  | { type: 'RESET_TO_IDLE' }
  | { type: 'SET_DRY_RUN'; dryRun: boolean }
  | { type: 'SET_AUTO_NEXT'; autoNext: boolean }
  | { type: 'SET_DEMO_SPEED'; demoSpeed: boolean }
  | { type: 'SET_ENV_OVERRIDE'; env: 'mock' | 'live' }
  | { type: 'SAVE_BLANK_SNAPSHOT' }
  | { type: 'RESUME_RUN' }
  | { type: 'RESOLVE_CHOICE'; fieldFrom: string; choice: string }
  | { type: 'HIGHLIGHT_FIELD'; selector: string }
  | { type: 'FETCH_FILE'; url: string }
  | { type: 'STATE_UPDATED'; state: RunState }
  | { type: 'RUNNER_READY'; url: string; embedded?: boolean; frameId?: number }
  | { type: 'CLAIM_RUN'; runId: string }
  | { type: 'SCROLL_IFRAME_INTO_VIEW' }
  | { type: 'GET_ACTIVE_PLAN' }
  | { type: 'DUMP_ACTIVE_TAB_FIELDS' }
  | {
      type: 'RUNNER_LOG_EVENT'
      entry: Omit<TimelineEntry, 'id' | 'timestamp'>
      patch?: Partial<
        Pick<
          RunState,
          | 'status'
          | 'currentStepIndex'
          | 'stepLabelBn'
          | 'lastActionBn'
          | 'checkpointMessageBn'
          | 'needsYou'
          | 'errorKind'
          | 'trackingNumber'
          | 'filledCount'
          | 'totalFieldCount'
          | 'fieldResults'
        >
      >
    }

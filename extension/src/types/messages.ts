import type { FilePayload } from '../lib/fieldFill'

export type RunStatus =
  | 'idle'
  | 'starting'
  | 'filling'
  | 'waiting_captcha'
  | 'waiting_otp'
  | 'waiting_payment'
  | 'needs_review'
  | 'completed'
  | 'stopped'
  | 'error'

export interface TimelineEntry {
  id: string
  timestamp: string
  event: string
  messageBn: string
  messageEn: string
  level: 'info' | 'success' | 'warning' | 'error'
}

export interface RunState {
  status: RunStatus
  serviceSlug: string | null
  taskId: string | null
  currentStepIndex: number
  totalSteps: number
  stepLabelBn: string
  checkpointMessageBn: string | null
  trackingNumber: string | null
  filledCount: number
  totalFieldCount: number
  timeline: TimelineEntry[]
}

export interface FillPlan {
  values: Record<string, unknown>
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
}

export interface DumpedFieldInfo {
  tag: string
  type: string
  id: string
  name: string
  label: string
  selector: string
  options?: Array<{ value: string; text: string }>
}

export type RuntimeMessage =
  | { type: 'START_FILL'; payload: StartFillPayload }
  | { type: 'START_DEMO_FILL' }
  | { type: 'GET_STATE' }
  | { type: 'STOP_RUN' }
  | { type: 'STATE_UPDATED'; state: RunState }
  | { type: 'RUNNER_READY'; url: string }
  | { type: 'GET_ACTIVE_PLAN' }
  | { type: 'DUMP_ACTIVE_TAB_FIELDS' }
  | {
      type: 'RUNNER_LOG_EVENT'
      entry: Omit<TimelineEntry, 'id' | 'timestamp'>
      patch?: Partial<Pick<RunState, 'status' | 'currentStepIndex' | 'stepLabelBn' | 'checkpointMessageBn' | 'trackingNumber' | 'filledCount' | 'totalFieldCount'>>
    }

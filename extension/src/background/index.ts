import type { FillPlan, RunState, RuntimeMessage, TimelineEntry } from '../types/messages'
import { narrateEvent } from '../lib/narration'
import { getServiceMap } from '../maps/registry'
import {
  isAllowedPortalOrigin,
  validateApiBaseUrl,
  validateSenderForMessage,
  validateStartFillPayload,
} from '../lib/security'

const SESSION_STATE_KEY = 'dishari_run_state'
const SESSION_TOKEN_KEY = 'dishari_fill_token'
const SESSION_PLAN_KEY = 'dishari_fill_plan'
const SESSION_TAB_KEY = 'dishari_target_tab_id'
const SESSION_API_KEY = 'dishari_api_base'
const SESSION_TTL_ALARM = 'dishari_session_expiry'
const SESSION_TTL_MINUTES = 15

const INITIAL_STATE: RunState = {
  status: 'idle',
  serviceSlug: null,
  taskId: null,
  currentStepIndex: 0,
  totalSteps: 0,
  stepLabelBn: '',
  checkpointMessageBn: null,
  trackingNumber: null,
  filledCount: 0,
  totalFieldCount: 0,
  timeline: [],
}

async function getState(): Promise<RunState> {
  const res = await chrome.storage.session.get(SESSION_STATE_KEY)
  return (res[SESSION_STATE_KEY] as RunState | undefined) ?? { ...INITIAL_STATE }
}

async function setState(next: RunState): Promise<void> {
  await chrome.storage.session.set({ [SESSION_STATE_KEY]: next })
  chrome.runtime.sendMessage({ type: 'STATE_UPDATED', state: next } satisfies RuntimeMessage).catch(() => {})
}

async function clearSensitiveSessionData(): Promise<void> {
  await chrome.alarms.clear(SESSION_TTL_ALARM).catch(() => {})
  await chrome.storage.session.remove([
    SESSION_TOKEN_KEY,
    SESSION_PLAN_KEY,
    SESSION_TAB_KEY,
    SESSION_API_KEY,
  ])
}

async function appendTimeline(
  entry: Omit<TimelineEntry, 'id' | 'timestamp'>,
  patch: Partial<RunState> = {}
): Promise<RunState> {
  const prev = await getState()
  const fullEntry: TimelineEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  }
  const next: RunState = {
    ...prev,
    ...patch,
    timeline: [...prev.timeline.slice(-60), fullEntry],
  }
  await setState(next)
  return next
}

chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true }).catch(() => {})

// Purge token & PII if target tab closes
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
  if (stored[SESSION_TAB_KEY] === tabId) {
    await clearSensitiveSessionData()
    const narrated = narrateEvent({ type: 'TAB_CLOSED' })
    await appendTimeline(
      {
        event: 'TAB_CLOSED',
        messageBn: narrated.messageBn,
        messageEn: narrated.messageEn,
        level: narrated.level,
      },
      { status: 'stopped', checkpointMessageBn: null }
    )
  }
})

// Purge token & PII if target tab navigates away from allowed portal origin
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (!changeInfo.url) return
  const stored = await chrome.storage.session.get([SESSION_TAB_KEY, SESSION_STATE_KEY])
  const targetTabId = stored[SESSION_TAB_KEY] as number | undefined
  const state = stored[SESSION_STATE_KEY] as RunState | undefined
  if (targetTabId === tabId && state?.serviceSlug && state.status !== 'idle' && state.status !== 'completed') {
    if (!isAllowedPortalOrigin(state.serviceSlug, changeInfo.url)) {
      await clearSensitiveSessionData()
      await appendTimeline(
        {
          event: 'ORIGIN_CHANGED',
          messageBn: 'অননুমোদিত ওয়েবসাইটে চলে যাওয়ায় অটো-ফিল টোকেন ও তথ্য মুছে ফেলা হয়েছে।',
          messageEn: 'Cleared autofill token and data after navigating away from the allowed portal.',
          level: 'warning',
        },
        { status: 'stopped', checkpointMessageBn: null }
      )
    }
  }
})

// Enforce 15-minute local TTL expiry
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== SESSION_TTL_ALARM) return
  const state = await getState()
  await clearSensitiveSessionData()
  if (state.status !== 'idle' && state.status !== 'completed' && state.status !== 'stopped') {
    const narrated = narrateEvent({ type: 'SESSION_EXPIRED' })
    await appendTimeline(
      {
        event: 'SESSION_EXPIRED',
        messageBn: narrated.messageBn,
        messageEn: narrated.messageEn,
        level: narrated.level,
      },
      { status: 'stopped', checkpointMessageBn: null }
    )
  }
})

async function beginFillSession(
  serviceSlug: string,
  taskId: string,
  fillToken: string,
  plan: FillPlan,
  windowId: number | undefined,
  apiBaseUrl: string
) {
  const fieldMap = getServiceMap(serviceSlug)
  if (!fieldMap) {
    throw new Error(`Unsupported autofill service: ${serviceSlug}`)
  }

  const validatedApi = validateApiBaseUrl(apiBaseUrl)
  if (!validatedApi) {
    throw new Error('Disallowed API base URL')
  }

  const envKey = fieldMap.env === 'live' ? 'live' : 'mock'
  const entryUrl = fieldMap.entryUrls[envKey]
  if (!entryUrl || !isAllowedPortalOrigin(serviceSlug, entryUrl)) {
    throw new Error('Disallowed portal entry URL')
  }

  // Clear any prior session before starting a new one
  await clearSensitiveSessionData()

  // Open target portal tab FIRST and store SESSION_TAB_KEY BEFORE exposing active state
  const tab = await chrome.tabs.create({ url: entryUrl, active: true })
  if (tab.id === undefined) {
    throw new Error('Failed to open portal tab')
  }

  await chrome.storage.session.set({
    [SESSION_TOKEN_KEY]: fillToken,
    [SESSION_PLAN_KEY]: plan,
    [SESSION_TAB_KEY]: tab.id,
    [SESSION_API_KEY]: validatedApi,
  })
  await chrome.alarms.create(SESSION_TTL_ALARM, { delayInMinutes: SESSION_TTL_MINUTES })

  if (windowId !== undefined) {
    chrome.sidePanel?.open?.({ windowId }).catch(() => {})
  }

  const totalFields = fieldMap.steps.reduce((acc: number, s) => acc + s.fields.length, 0)
  const next: RunState = {
    status: 'starting',
    serviceSlug,
    taskId,
    currentStepIndex: 0,
    totalSteps: fieldMap.steps.length,
    stepLabelBn: fieldMap.steps[0]?.titleBn ?? '',
    checkpointMessageBn: null,
    trackingNumber: null,
    filledCount: 0,
    totalFieldCount: totalFields,
    timeline: [
      {
        id: `${Date.now()}-start`,
        timestamp: new Date().toISOString(),
        event: 'SESSION_STARTED',
        messageBn: `${fieldMap.steps[0]?.titleBn ?? fieldMap.service} অটো-ফিল শুরু হয়েছে।`,
        messageEn: `Started autofill for ${fieldMap.service}.`,
        level: 'info',
      },
    ],
  }
  await setState(next)
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  ;(async () => {
    const stored = await chrome.storage.session.get([SESSION_TAB_KEY, SESSION_STATE_KEY])
    const targetTabId = stored[SESSION_TAB_KEY] as number | undefined
    const activeState = stored[SESSION_STATE_KEY] as RunState | undefined

    const senderCheck = validateSenderForMessage(message?.type, sender, {
      runtimeId: chrome.runtime.id,
      extensionBaseUrl: chrome.runtime.getURL(''),
      targetTabId,
      activeServiceSlug: activeState?.serviceSlug ?? null,
    })

    if (!senderCheck.allowed) {
      sendResponse({ ok: false, error: senderCheck.reason })
      return
    }

    if (message.type === 'GET_STATE') {
      const state = await getState()
      sendResponse({ ok: true, state })
      return
    }

    if (message.type === 'STOP_RUN') {
      await clearSensitiveSessionData()
      await appendTimeline(
        {
          event: 'STOP_RUN',
          messageBn: 'অটো-ফিল বন্ধ করা হয়েছে এবং টোকেন মুছে ফেলা হয়েছে।',
          messageEn: 'Autofill stopped and token cleared.',
          level: 'warning',
        },
        { status: 'stopped', checkpointMessageBn: null }
      )
      sendResponse({ ok: true })
      return
    }

    if (message.type === 'START_FILL') {
      const validated = validateStartFillPayload(message.payload)
      if (!validated.ok) {
        sendResponse({ ok: false, error: validated.error })
        return
      }
      try {
        await beginFillSession(
          validated.payload.serviceSlug,
          validated.payload.taskId,
          validated.payload.fillToken,
          validated.payload.plan,
          sender.tab?.windowId,
          validated.payload.apiBaseUrl
        )
        sendResponse({ ok: true })
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Start failed' })
      }
      return
    }

    if (message.type === 'GET_ACTIVE_PLAN') {
      const res = await chrome.storage.session.get([SESSION_PLAN_KEY, SESSION_STATE_KEY])
      const state = res[SESSION_STATE_KEY] as RunState | undefined
      const plan = res[SESSION_PLAN_KEY] as FillPlan | undefined
      const active =
        Boolean(plan) &&
        Boolean(state) &&
        state!.status !== 'idle' &&
        state!.status !== 'stopped' &&
        state!.status !== 'completed' &&
        state!.status !== 'error'
      sendResponse({ ok: true, active, plan: active ? plan : null, state })
      return
    }

    if (message.type === 'RUNNER_LOG_EVENT') {
      const { entry, patch } = message
      const next = await appendTimeline(entry, patch ?? {})

      if (next.taskId) {
        const sessionData = await chrome.storage.session.get([SESSION_TOKEN_KEY, SESSION_API_KEY])
        const token = sessionData[SESSION_TOKEN_KEY] as string | undefined
        const rawApiBase = sessionData[SESSION_API_KEY] as string | undefined
        const apiBase = validateApiBaseUrl(rawApiBase)
        if (token && apiBase) {
          try {
            const backendStatus =
              next.status === 'waiting_captcha' ||
              next.status === 'waiting_otp' ||
              next.status === 'waiting_payment'
                ? 'waiting_user'
                : next.status === 'stopped'
                  ? 'cancelled'
                  : next.status
            const checkpoint =
              next.status === 'waiting_captcha'
                ? 'captcha'
                : next.status === 'waiting_otp'
                  ? 'otp'
                  : next.status === 'waiting_payment'
                    ? 'payment'
                    : null

            await fetch(`${apiBase}/fill-sessions/${encodeURIComponent(next.taskId)}/events`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                step: next.currentStepIndex,
                status: backendStatus,
                checkpoint,
                trackingNumber: next.trackingNumber,
                messageBn: entry.messageBn,
                messageEn: entry.messageEn,
                filledCount: next.filledCount,
                totalCount: next.totalFieldCount,
              }),
            })
          } catch {
            // Backend sync failure should not break extension UI
          }
        }
      }

      if (next.status === 'completed' || next.status === 'stopped' || next.status === 'error') {
        await clearSensitiveSessionData()
      }

      sendResponse({ ok: true })
      return
    }

    if (message.type === 'RUNNER_READY') {
      sendResponse({ ok: true })
      return
    }

    sendResponse({ ok: false, error: 'Unsupported message type' })
  })()

  return true
})

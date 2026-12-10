import birthRegMapRaw from '../maps/birth-registration.json'
import { FormFieldMapSchema } from '../maps/schema'
import { narrateEvent } from '../lib/narration'
import type { FillPlan, RunState, RuntimeMessage, TimelineEntry } from '../types/messages'

const SESSION_STATE_KEY = 'dishari_run_state'
const SESSION_TOKEN_KEY = 'dishari_fill_token'
const SESSION_PLAN_KEY = 'dishari_fill_plan'
const SESSION_TAB_KEY = 'dishari_target_tab_id'
const SESSION_API_KEY = 'dishari_api_base'

const birthRegMap = FormFieldMapSchema.parse(birthRegMapRaw)

const INITIAL_STATE: RunState = {
  status: 'idle',
  serviceSlug: null,
  taskId: null,
  currentStepIndex: 0,
  totalSteps: birthRegMap.steps.length,
  stepLabelBn: 'প্রস্তুত',
  checkpointMessageBn: null,
  trackingNumber: null,
  filledCount: 0,
  totalFieldCount: 0,
  timeline: [],
}

// Built-in demo plan used only when testing Milestone 2 standalone without backend session
const DEMO_MOCK_PLAN: FillPlan = {
  values: {
    'office.division': 'ঢাকা',
    'office.district': 'ঢাকা',
    'office.upazila': 'ধানমন্ডি',
    'office.officeName': 'ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-১)',
    'office.deliveryAddress': 'বাড়ি ১২, রোড ৪, ধানমন্ডি, ঢাকা',
    'child.nameBn': 'আয়ান আহমেদ',
    'child.nameEn': 'Ayan Ahmed',
    'child.dob': '2024-05-14',
    'child.gender': 'পুরুষ',
    'child.birthCountry': 'বাংলাদেশ',
    'child.birthOrder': '1',
    'child.addressBn': 'বাড়ি ১২, রোড ৪, ধানমন্ডি, ঢাকা',
    'child.addressEn': 'House 12, Road 4, Dhanmondi, Dhaka',
    'father.nameBn': 'আহমেদ জামিল',
    'father.nameEn': 'Ahmed Jamil',
    'father.nid': '1990269123456',
    'father.nationality': 'বাংলাদেশী',
    'mother.nameBn': 'তানজিলা রহমান',
    'mother.nameEn': 'Tanzila Rahman',
    'mother.nid': '1993269654321',
    'mother.nationality': 'বাংলাদেশী',
  },
  files: [
    {
      key: 'documents.hospital_certificate',
      url: 'data:text/plain;base64,RGlzaGFyaSBNb2NrIEhvc3BpdGFsIEJpcnRoIENlcnRpZmljYXRl',
      fileName: 'hospital-birth-cert.txt',
      mimeType: 'text/plain',
    },
  ],
}

function makeEntry(
  event: string,
  messageBn: string,
  messageEn: string,
  level: TimelineEntry['level'] = 'info'
): TimelineEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    event,
    messageBn,
    messageEn,
    level,
  }
}

async function getState(): Promise<RunState> {
  const res = await chrome.storage.session.get(SESSION_STATE_KEY)
  return (res[SESSION_STATE_KEY] as RunState | undefined) ?? INITIAL_STATE
}

async function setState(next: RunState): Promise<void> {
  await chrome.storage.session.set({ [SESSION_STATE_KEY]: next })
  chrome.runtime.sendMessage({ type: 'STATE_UPDATED', state: next } satisfies RuntimeMessage).catch(() => {})
}

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {})
  }
})

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
  if (stored[SESSION_TAB_KEY] !== tabId) return

  const prev = await getState()
  const activeStatuses = ['starting', 'filling', 'waiting_captcha', 'waiting_otp', 'waiting_payment', 'needs_review']
  if (!activeStatuses.includes(prev.status)) return

  await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
  const n = narrateEvent({ type: 'TAB_CLOSED' })
  await setState({
    ...prev,
    status: 'error',
    checkpointMessageBn: null,
    timeline: [...prev.timeline, makeEntry(n.event, n.messageBn, n.messageEn, n.level)],
  })
})

async function beginFillSession(
  serviceSlug: string,
  taskId: string,
  fillToken: string,
  plan: FillPlan,
  windowId?: number,
  apiBaseUrl?: string
) {
  await chrome.storage.session.set({
    [SESSION_TOKEN_KEY]: fillToken,
    [SESSION_PLAN_KEY]: plan,
    [SESSION_API_KEY]: apiBaseUrl || 'http://localhost:5000/api',
  })

  if (windowId !== undefined && chrome.sidePanel?.open) {
    try {
      await chrome.sidePanel.open({ windowId })
    } catch {
      // Ignore if already open
    }
  }

  const next: RunState = {
    status: 'starting',
    serviceSlug,
    taskId,
    currentStepIndex: 1,
    totalSteps: birthRegMap.steps.length,
    stepLabelBn: 'পোর্টাল খোলা হচ্ছে…',
    checkpointMessageBn: null,
    trackingNumber: null,
    filledCount: 0,
    totalFieldCount: birthRegMap.steps.reduce((acc, s) => acc + s.fields.length, 0),
    timeline: [
      makeEntry(
        'SESSION_STARTED',
        `সেবা (${serviceSlug}) অটো-ফিল শুরু হয়েছে।`,
        `Autofill started for ${serviceSlug}.`,
        'info'
      ),
    ],
  }
  await setState(next)

  const entryUrl = birthRegMap.entryUrls[birthRegMap.env]
  const tab = await chrome.tabs.create({ url: entryUrl, active: true })
  if (tab.id !== undefined) {
    await chrome.storage.session.set({ [SESSION_TAB_KEY]: tab.id })
  }
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (message.type === 'GET_STATE') {
    getState().then((state) => sendResponse({ ok: true, state }))
    return true
  }

  if (message.type === 'STOP_RUN') {
    getState().then(async (prev) => {
      await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      const next: RunState = {
        ...prev,
        status: 'stopped',
        checkpointMessageBn: null,
        timeline: [
          ...prev.timeline,
          makeEntry('RUN_STOPPED', 'আপনার নির্দেশে অটো-ফিল বন্ধ করা হয়েছে।', 'Autofill stopped by user.', 'warning'),
        ],
      }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'START_FILL') {
    const { serviceSlug, taskId, fillToken, plan, apiBaseUrl } = message.payload
    beginFillSession(serviceSlug, taskId, fillToken, plan ?? DEMO_MOCK_PLAN, sender.tab?.windowId, apiBaseUrl)
      .then(() => sendResponse({ ok: true, taskId }))
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Start failed' }))
    return true
  }

  if (message.type === 'START_DEMO_FILL') {
    beginFillSession('birth-registration', `demo-${Date.now()}`, 'demo-token', DEMO_MOCK_PLAN, sender.tab?.windowId)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Demo start failed' }))
    return true
  }

  if (message.type === 'GET_ACTIVE_PLAN') {
    ;(async () => {
      const data = await chrome.storage.session.get([SESSION_STATE_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      const state = (data[SESSION_STATE_KEY] as RunState | undefined) ?? INITIAL_STATE
      const plan = data[SESSION_PLAN_KEY] as FillPlan | undefined
      const targetTabId = data[SESSION_TAB_KEY] as number | undefined

      const isActive = ['starting', 'filling', 'waiting_captcha', 'waiting_otp', 'waiting_payment', 'needs_review'].includes(
        state.status
      )
      const isMatchingTab = !targetTabId || sender.tab?.id === targetTabId

      if (!isActive || !plan || !isMatchingTab) {
        sendResponse({ ok: false })
        return
      }
      sendResponse({ ok: true, plan, state })
    })()
    return true
  }

  if (message.type === 'RUNNER_LOG_EVENT') {
    getState().then(async (prev) => {
      const next: RunState = {
        ...prev,
        ...message.patch,
        timeline: [
          ...prev.timeline,
          makeEntry(message.entry.event, message.entry.messageBn, message.entry.messageEn, message.entry.level),
        ],
      }

      // Forward progress to Dishari backend if this is a real session
      if (next.taskId && !next.taskId.startsWith('demo-')) {
        const stored = await chrome.storage.session.get([SESSION_TOKEN_KEY, SESSION_API_KEY])
        const token = stored[SESSION_TOKEN_KEY] as string | undefined
        const apiBase = (stored[SESSION_API_KEY] as string | undefined) || 'http://localhost:5000/api'
        if (token) {
          try {
            const resp = await fetch(`${apiBase.replace(/\/$/, '')}/fill-sessions/${encodeURIComponent(next.taskId)}/events`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                step: next.currentStepIndex,
                status: next.status,
                checkpoint: next.checkpointMessageBn ? next.status : null,
                trackingNumber: next.trackingNumber,
                messageBn: message.entry.messageBn,
                messageEn: message.entry.messageEn,
                filledCount: next.filledCount,
                totalCount: next.totalFieldCount,
              }),
            })
            if (resp.status === 401) {
              const expired = narrateEvent({ type: 'SESSION_EXPIRED' })
              next.status = 'error'
              next.checkpointMessageBn = null
              next.timeline.push(makeEntry(expired.event, expired.messageBn, expired.messageEn, expired.level))
              await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
            }
          } catch {
            // Backend may be offline during local demo; keep extension running
          }
        }
      }

      if (next.status === 'completed') {
        await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      }
      await setState(next)
      sendResponse({ ok: true })
    })
    return true
  }

  if (message.type === 'RUNNER_READY') {
    sendResponse({ ok: true })
    return false
  }

  if (message.type === 'DUMP_ACTIVE_TAB_FIELDS') {
    ;(async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
        if (!activeTab?.id) {
          sendResponse({ ok: false, error: 'No active tab found' })
          return
        }
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            const els = Array.from(document.querySelectorAll('input, select, textarea'))
            return els.map((el) => {
              const id = el.id || ''
              const name = el.getAttribute('name') || ''
              const tag = el.tagName.toLowerCase()
              const type = el.getAttribute('type') || tag
              let label = ''
              if (id) {
                const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`)
                if (lbl) label = (lbl.textContent || '').trim()
              }
              if (!label) {
                const parentLabel = el.closest('label')
                if (parentLabel) label = (parentLabel.textContent || '').trim()
              }
              if (!label) {
                label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''
              }
              const selector = id ? `#${id}` : name ? `${tag}[name="${name}"]` : tag
              const item: {
                tag: string
                type: string
                id: string
                name: string
                label: string
                selector: string
                options?: Array<{ value: string; text: string }>
              } = { tag, type, id, name, label, selector }

              if (el instanceof HTMLSelectElement) {
                item.options = Array.from(el.options).map((o) => ({
                  value: o.value,
                  text: o.text.trim(),
                }))
              }
              return item
            })
          },
        })
        const fields = results?.[0]?.result ?? []
        sendResponse({ ok: true, fields })
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Cannot inspect this page (check host permissions)',
        })
      }
    })()
    return true
  }

  return false
})

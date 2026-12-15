import { getMap, inferServiceSlugFromUrl } from '../maps'
import { narrateEvent } from '../lib/narration'
import { containsSensitiveIdNumber } from '../lib/redact'
import { isAllowedPortalOrigin, validateApiBaseUrl } from '../lib/security'
import type { ExtensionAuthState, FillPlan, RunState, RunStatus, RuntimeMessage, TimelineEntry } from '../types/messages'

const SESSION_STATE_KEY = 'dishari_run_state'
const SESSION_TOKEN_KEY = 'dishari_fill_token'
const SESSION_PLAN_KEY = 'dishari_fill_plan'
const SESSION_TAB_KEY = 'dishari_target_tab_id'
const SESSION_API_KEY = 'dishari_api_base'
const SESSION_PROGRESS_KEY = 'dishari_runner_progress'
const SESSION_EXT_TOKEN_KEY = 'dishari_ext_token'
const SESSION_EXT_USER_KEY = 'dishari_ext_user'
const SESSION_EXT_API_KEY = 'dishari_ext_api_base'
const MAX_TIMELINE_ENTRIES = 50
const MAX_FILE_BYTES = 5 * 1024 * 1024

const INITIAL_STATE: RunState = {
  runId: null,
  mode: 'tab',
  claimedFrameId: null,
  status: 'idle',
  serviceSlug: null,
  taskId: null,
  currentStepIndex: 0,
  totalSteps: 0,
  stepLabelBn: 'প্রস্তুত',
  lastActionBn: null,
  checkpointMessageBn: null,
  needsYou: null,
  errorKind: null,
  trackingNumber: null,
  filledCount: 0,
  totalFieldCount: 0,
  fieldResults: {},
  dryRun: false,
  autoNext: true,
  demoSpeed: true,
  envOverride: 'mock',
  timeline: [],
}

// Built-in demo plan used only in Developer Mode when testing without backend session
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
      url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      fileName: 'hospital-birth-cert.png',
      mimeType: 'image/png',
    },
  ],
}

let stateWriteQueue: Promise<unknown> = Promise.resolve()

function enqueueStateTask<T>(fn: () => Promise<T>): Promise<T> {
  const next = stateWriteQueue.then(fn, fn)
  stateWriteQueue = next.catch(() => {})
  return next
}

function capTimeline(entries: TimelineEntry[]): TimelineEntry[] {
  return entries.length > MAX_TIMELINE_ENTRIES ? entries.slice(-MAX_TIMELINE_ENTRIES) : entries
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

function syncBadge(status: RunStatus): void {
  if (!chrome.action?.setBadgeText) return
  const needsUser =
    status === 'waiting_login' ||
    status === 'waiting_captcha' ||
    status === 'waiting_otp' ||
    status === 'waiting_payment' ||
    status === 'needs_review'
  const running = status === 'starting' || status === 'filling'

  if (needsUser) {
    chrome.action.setBadgeText({ text: '!' }).catch(() => {})
    chrome.action.setBadgeBackgroundColor({ color: '#C8102E' }).catch(() => {})
  } else if (running) {
    chrome.action.setBadgeText({ text: '…' }).catch(() => {})
    chrome.action.setBadgeBackgroundColor({ color: '#006A4E' }).catch(() => {})
  } else {
    chrome.action.setBadgeText({ text: '' }).catch(() => {})
  }
}

function openSidePanelImmediately(windowId?: number): void {
  if (windowId === undefined || !chrome.sidePanel?.open) return
  try {
    const maybePromise = chrome.sidePanel.open({ windowId })
    if (maybePromise && typeof maybePromise.catch === 'function') {
      maybePromise.catch(() => {
        notifyToolbarClickFallback()
      })
    }
  } catch {
    notifyToolbarClickFallback()
  }
}

function notifyToolbarClickFallback(): void {
  chrome.action?.setBadgeText({ text: '!' }).catch(() => {})
  chrome.action?.setBadgeBackgroundColor({ color: '#C8102E' }).catch(() => {})
  chrome.notifications?.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'দিশারী অটো-ফিল',
    message: 'টুলবারের দিশারী আইকনে ক্লিক করুন',
  })
}

async function getAuthState(): Promise<ExtensionAuthState> {
  const res = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_USER_KEY, SESSION_EXT_API_KEY])
  const token = res[SESSION_EXT_TOKEN_KEY]
  const user = res[SESSION_EXT_USER_KEY] ?? null
  const apiBaseUrl = (res[SESSION_EXT_API_KEY] as string | undefined) || 'https://dishari-website.onrender.com/api'
  return {
    authenticated: typeof token === 'string' && token.length > 0 && Boolean(user),
    user,
    apiBaseUrl,
  }
}

async function clearAuthState(): Promise<void> {
  await chrome.storage.session.remove([SESSION_EXT_TOKEN_KEY, SESSION_EXT_USER_KEY])
  const auth = await getAuthState()
  chrome.runtime.sendMessage({ type: 'AUTH_STATE_UPDATED', auth } satisfies RuntimeMessage).catch(() => {})
}

async function highlightRefOnTab(tabId: number, ref: string): Promise<boolean> {
  const resp = await chrome.tabs
    .sendMessage(tabId, { type: 'HIGHLIGHT_REF', ref } satisfies RuntimeMessage)
    .catch(() => null)
  if (resp?.ok) return true
  if (!/^e\d{1,4}$/.test(ref)) return false

  const results = await chrome.scripting
    .executeScript({
      target: { tabId },
      args: [ref],
      func: (refId: string) => {
        const el = document.querySelector(`[data-dishari-ref="${refId}"]`) as HTMLElement | null
        if (!el) return false
        document.querySelectorAll('[data-dishari-highlighted="1"]').forEach((prev) => {
          const p = prev as HTMLElement
          p.style.outline = p.dataset.dishariPrevOutline || ''
          p.style.boxShadow = p.dataset.dishariPrevShadow || ''
          p.removeAttribute('data-dishari-highlighted')
        })
        el.dataset.dishariPrevOutline = el.style.outline
        el.dataset.dishariPrevShadow = el.style.boxShadow
        el.setAttribute('data-dishari-highlighted', '1')
        el.style.outline = '3px solid #C8102E'
        el.style.boxShadow = '0 0 0 4px rgba(200,16,46,0.22)'
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return true
      },
    })
    .catch(() => null)
  return Boolean(results?.[0]?.result)
}

async function openSidePanelWithFallback(tabId?: number, windowId?: number): Promise<boolean> {
  if (!chrome.sidePanel) {
    notifyToolbarClickFallback()
    return true
  }
  try {
    if (tabId !== undefined && chrome.sidePanel.setOptions) {
      await chrome.sidePanel.setOptions({ tabId, path: 'sidepanel.html', enabled: true }).catch(() => {})
    }
    if (chrome.sidePanel.open) {
      if (tabId !== undefined) {
        await chrome.sidePanel.open({ tabId })
        return false
      }
      if (windowId !== undefined) {
        await chrome.sidePanel.open({ windowId })
        return false
      }
    }
  } catch {
    // User gesture did not carry across bridge message -> fall back to badge + in-page prompt
  }
  notifyToolbarClickFallback()
  return true
}

async function getState(): Promise<RunState> {
  const res = await chrome.storage.session.get(SESSION_STATE_KEY)
  return (res[SESSION_STATE_KEY] as RunState | undefined) ?? INITIAL_STATE
}

async function setState(next: RunState): Promise<void> {
  const normalized: RunState = {
    ...next,
    timeline: capTimeline(next.timeline),
  }
  await chrome.storage.session.set({ [SESSION_STATE_KEY]: normalized })
  syncBadge(normalized.status)
  chrome.runtime.sendMessage({ type: 'STATE_UPDATED', state: normalized } satisfies RuntimeMessage).catch(() => {})

  if (normalized.mode === 'embedded') {
    const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
    const tabId = stored[SESSION_TAB_KEY] as number | undefined
    if (tabId !== undefined) {
      chrome.tabs.sendMessage(tabId, { type: 'STATE_UPDATED', state: normalized } satisfies RuntimeMessage).catch(() => {})
    }
  }
}

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel?.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {})
  }
  syncBadge('idle')
})

chrome.tabs.onRemoved.addListener((tabId) => {
  enqueueStateTask(async () => {
    const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
    if (stored[SESSION_TAB_KEY] !== tabId) return

    const prev = await getState()
    const activeStatuses: RunStatus[] = [
      'starting',
      'filling',
      'waiting_captcha',
      'waiting_otp',
      'waiting_payment',
      'needs_review',
    ]
    if (!activeStatuses.includes(prev.status)) return

    await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
    const n = narrateEvent({ type: 'TAB_CLOSED' })
    await setState({
      ...prev,
      status: 'error',
      errorKind: 'tab_closed',
      needsYou: null,
      checkpointMessageBn: null,
      lastActionBn: n.messageBn,
      timeline: capTimeline([...prev.timeline, makeEntry(n.event, n.messageBn, n.messageEn, n.level)]),
    })
  })
})

async function beginFillSession(
  serviceSlug: string,
  taskId: string,
  fillToken: string,
  plan: FillPlan,
  apiBaseUrl?: string,
  dryRunOverride?: boolean,
  mockHard?: boolean,
  mode: 'embedded' | 'tab' = 'tab',
  senderTabId?: number,
  preserveProgress?: boolean
) {
  const map = getMap(serviceSlug)
  if (!map) {
    throw new Error('এই সেবার জন্য অটো-ফিল ম্যাপ পাওয়া যায়নি।')
  }

  const prev = await getState()
  const runId = preserveProgress && prev.runId ? prev.runId : `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  const dryRun = dryRunOverride ?? prev.dryRun ?? false

  if (!preserveProgress) {
    await chrome.storage.session.remove(SESSION_PROGRESS_KEY)
  }
  await chrome.storage.session.set({
    [SESSION_TOKEN_KEY]: fillToken,
    [SESSION_PLAN_KEY]: plan,
    [SESSION_API_KEY]: apiBaseUrl || 'http://localhost:5000/api',
  })

  if (mode === 'embedded' && senderTabId !== undefined) {
    await chrome.storage.session.set({ [SESSION_TAB_KEY]: senderTabId })
  }

  const next: RunState = {
    runId,
    mode,
    claimedFrameId: null,
    status: 'starting',
    serviceSlug,
    taskId,
    currentStepIndex: preserveProgress ? prev.currentStepIndex || 1 : 1,
    totalSteps: map.steps.length,
    stepLabelBn: preserveProgress ? prev.stepLabelBn : map.steps[0]?.titleBn || 'পোর্টাল খোলা হচ্ছে…',
    lastActionBn: preserveProgress ? 'নতুন ট্যাবে আগের ধাপ থেকে পুনরায় শুরু হচ্ছে…' : 'সরকারি ফর্ম খোলা হচ্ছে…',
    checkpointMessageBn: null,
    needsYou: null,
    errorKind: null,
    trackingNumber: null,
    filledCount: preserveProgress ? prev.filledCount : 0,
    totalFieldCount: map.steps.reduce((acc, s) => acc + s.fields.length, 0),
    fieldResults: preserveProgress ? prev.fieldResults : {},
    dryRun,
    autoNext: prev.autoNext ?? true,
    demoSpeed: prev.demoSpeed ?? true,
    envOverride: prev.envOverride ?? map.env,
    timeline: preserveProgress
      ? capTimeline([
          ...prev.timeline,
          makeEntry('SESSION_HANDOFF', 'নতুন ট্যাবে আগের অগ্রগতিসহ পুনরায় শুরু হয়েছে।', 'Resumed in new tab with saved progress.', 'info'),
        ])
      : [
          makeEntry(
            'SESSION_STARTED',
            `সেবা (${serviceSlug}) অটো-ফিল শুরু হয়েছে।`,
            `Autofill started for ${serviceSlug}.`,
            'info'
          ),
        ],
  }
  await setState(next)

  if (mode === 'embedded' && senderTabId !== undefined) {
    chrome.tabs.sendMessage(senderTabId, { type: 'RUN_ON_CURRENT_TAB' } satisfies RuntimeMessage).catch(() => {})
  } else if (mode === 'tab') {
    const activeEnv = prev.envOverride ?? map.env
    const baseEntryUrl = map.entryUrls[activeEnv]
    const entryUrl = activeEnv === 'mock' && mockHard ? `${baseEntryUrl}?hard=1` : baseEntryUrl
    const tab = await chrome.tabs.create({ url: entryUrl, active: true })
    if (tab.id !== undefined) {
      await chrome.storage.session.set({ [SESSION_TAB_KEY]: tab.id })
    }
  }
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, sender, sendResponse) => {
  if (message.type === 'GET_STATE') {
    getState().then((state) => sendResponse({ ok: true, state }))
    return true
  }

  if (message.type === 'RESET_TO_IDLE') {
    enqueueStateTask(async () => {
      const prev = await getState()
      await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      const next: RunState = {
        ...INITIAL_STATE,
        dryRun: prev.dryRun ?? false,
      }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'SET_DRY_RUN') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = { ...prev, dryRun: Boolean(message.dryRun) }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'SET_AUTO_NEXT') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = { ...prev, autoNext: Boolean(message.autoNext) }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'SET_DEMO_SPEED') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = { ...prev, demoSpeed: Boolean(message.demoSpeed) }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'SET_ENV_OVERRIDE') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = { ...prev, envOverride: message.env }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'SAVE_BLANK_SNAPSHOT') {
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
            const clone = document.documentElement.cloneNode(true) as HTMLElement
            clone.querySelectorAll('input').forEach((el) => {
              el.removeAttribute('value')
              el.removeAttribute('checked')
            })
            clone.querySelectorAll('textarea').forEach((el) => {
              el.textContent = ''
            })
            clone.querySelectorAll('option').forEach((el) => {
              el.removeAttribute('selected')
            })
            return {
              html: '<!doctype html>\n' + clone.outerHTML,
              innerText: document.body?.innerText || '',
              host: window.location.hostname || 'page',
            }
          },
        })
        const out = results?.[0]?.result as { html: string; innerText: string; host: string } | undefined
        if (!out?.html) {
          sendResponse({ ok: false, error: 'Snapshot failed' })
          return
        }
        if (containsSensitiveIdNumber(out.innerText) || containsSensitiveIdNumber(out.html)) {
          sendResponse({
            ok: false,
            error:
              'নিরাপত্তা সতর্কতা: পেজে ১০, ১৩ বা ১৭ ডিজিটের ব্যক্তিগত নম্বর থাকায় স্ন্যাপশট সংরক্ষণ করা হয়নি। লগ-ইন করা পেজে শুধু Field Inspector ব্যবহার করুন।',
          })
          return
        }
        sendResponse({
          ok: true,
          html: out.html,
          filename: `${out.host}-blank-${Date.now()}.html`,
        })
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'Cannot snapshot this page',
        })
      }
    })()
    return true
  }

  if (message.type === 'RESUME_RUN') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = {
        ...prev,
        status: 'filling',
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: 'ফর্ম পূরণ পুনরায় শুরু হচ্ছে…',
      }
      await setState(next)
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
      const tabId = stored[SESSION_TAB_KEY] as number | undefined
      if (tabId !== undefined) {
        chrome.tabs.sendMessage(tabId, { type: 'RESUME_RUN' } satisfies RuntimeMessage).catch(() => {})
      }
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'RESOLVE_CHOICE') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const next: RunState = {
        ...prev,
        status: 'filling',
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: 'আপনার পছন্দ অনুযায়ী ঘর পূরণ হচ্ছে…',
      }
      await setState(next)
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
      const tabId = stored[SESSION_TAB_KEY] as number | undefined
      if (tabId !== undefined) {
        chrome.tabs
          .sendMessage(tabId, {
            type: 'RESOLVE_CHOICE',
            fieldFrom: message.fieldFrom,
            choice: message.choice,
          } satisfies RuntimeMessage)
          .catch(() => {})
      }
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'FETCH_FILE') {
    ;(async () => {
      try {
        const res = await fetch(message.url)
        if (!res.ok) {
          sendResponse({ ok: false, error: `HTTP ${res.status}` })
          return
        }
        const buf = await res.arrayBuffer()
        if (buf.byteLength > MAX_FILE_BYTES) {
          sendResponse({ ok: false, error: 'File exceeds 5MB limit' })
          return
        }
        const bytes = new Uint8Array(buf)
        let binary = ''
        for (let i = 0; i < bytes.length; i++) {
          binary += String.fromCharCode(bytes[i])
        }
        const base64 = btoa(binary)
        sendResponse({
          ok: true,
          base64,
          mimeType: res.headers.get('content-type') || undefined,
        })
      } catch (err) {
        sendResponse({
          ok: false,
          error: err instanceof Error ? err.message : 'File fetch failed',
        })
      }
    })()
    return true
  }

  if (message.type === 'HIGHLIGHT_FIELD') {
    ;(async () => {
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
      const tabId = stored[SESSION_TAB_KEY] as number | undefined
      if (tabId !== undefined) {
        chrome.tabs
          .sendMessage(tabId, { type: 'HIGHLIGHT_FIELD', selector: message.selector } satisfies RuntimeMessage)
          .catch(() => {})
      }
      sendResponse({ ok: true })
    })()
    return true
  }

  if (message.type === 'STOP_RUN') {
    enqueueStateTask(async () => {
      const prev = await getState()
      await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      const next: RunState = {
        ...prev,
        status: 'stopped',
        errorKind: null,
        needsYou: null,
        checkpointMessageBn: null,
        lastActionBn: 'আপনার নির্দেশে অটো-ফিল বন্ধ করা হয়েছে।',
        timeline: capTimeline([
          ...prev.timeline,
          makeEntry('RUN_STOPPED', 'আপনার নির্দেশে অটো-ফিল বন্ধ করা হয়েছে।', 'Autofill stopped by user.', 'warning'),
        ]),
      }
      await setState(next)
      sendResponse({ ok: true, state: next })
    })
    return true
  }

  if (message.type === 'START_FILL') {
    const { serviceSlug, taskId, fillToken, plan, apiBaseUrl, mockHard, mode, preserveProgress } = message.payload
    const fillMode = mode === 'embedded' ? 'embedded' : 'tab'
    if (fillMode === 'tab') {
      // Must be called synchronously before any await so Chrome preserves the user gesture
      openSidePanelImmediately(sender.tab?.windowId)
    }
    enqueueStateTask(() =>
      beginFillSession(
        serviceSlug,
        taskId,
        fillToken,
        plan ?? DEMO_MOCK_PLAN,
        apiBaseUrl,
        undefined,
        mockHard,
        fillMode,
        sender.tab?.id,
        preserveProgress
      )
    )
      .then(() => sendResponse({ ok: true, taskId }))
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Start failed' }))
    return true
  }

  if (message.type === 'START_DEMO_FILL') {
    openSidePanelImmediately(sender.tab?.windowId)
    enqueueStateTask(() =>
      beginFillSession(
        'birth-registration',
        `demo-${Date.now()}`,
        'demo-token',
        DEMO_MOCK_PLAN,
        undefined,
        message.dryRun
      )
    )
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Demo start failed' }))
    return true
  }

  if (message.type === 'FILL_CURRENT_TAB') {
    enqueueStateTask(async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab?.id || !activeTab.url) {
        sendResponse({ ok: false, error: 'সক্রিয় ট্যাব পাওয়া যায়নি।' })
        return
      }

      const isLive = activeTab.url.includes('bdris.gov.bd')
      const isMock = activeTab.url.includes('/mock/bdris')
      if (!isLive && !isMock) {
        sendResponse({ ok: false, error: 'অনুগ্রহ করে আগে জন্ম নিবন্ধন ফর্মের পেজটি খুলুন।' })
        return
      }

      const apiBase = 'http://localhost:5000/api'
      let plan: FillPlan | null = null
      try {
        const res = await fetch(`${apiBase}/fill-plan/birth-registration`, {
          headers: { 'x-user-id': '1' },
        })
        if (res.ok) {
          plan = (await res.json()) as FillPlan
        }
      } catch {
        // Backend unreachable; check fallback
      }

      if (!plan) {
        plan = DEMO_MOCK_PLAN
      }

      const runId = `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      const prev = await getState()
      await chrome.storage.session.remove(SESSION_PROGRESS_KEY)
      await chrome.storage.session.set({
        [SESSION_TOKEN_KEY]: `local-${runId}`,
        [SESSION_PLAN_KEY]: plan,
        [SESSION_API_KEY]: apiBase,
        [SESSION_TAB_KEY]: activeTab.id,
      })

      const detectedSlug = inferServiceSlugFromUrl(activeTab.url || '')
      const map = getMap(detectedSlug)
      if (!detectedSlug || !map) {
        sendResponse({ ok: false, error: 'এই পেজের জন্য অটো-ফিল ম্যাপ পাওয়া যায়নি।' })
        return
      }

      const next: RunState = {
        runId,
        status: 'filling',
        serviceSlug: detectedSlug,
        taskId: `tab-${runId}`,
        currentStepIndex: 1,
        totalSteps: map.steps.length,
        stepLabelBn: 'ফর্ম বিশ্লেষণ করা হচ্ছে…',
        lastActionBn: 'আপনার লকার থেকে তথ্য বসানো শুরু হচ্ছে…',
        checkpointMessageBn: null,
        needsYou: null,
        errorKind: null,
        trackingNumber: null,
        filledCount: 0,
        totalFieldCount: map.steps.reduce((acc, s) => acc + s.fields.length, 0),
        fieldResults: {},
        dryRun: prev.dryRun ?? false,
        envOverride: isLive ? 'live' : 'mock',
        timeline: [
          makeEntry(
            'SESSION_STARTED',
            'বর্তমান পেজে অটো-ফিল শুরু হয়েছে।',
            'Autofill started on current tab.',
            'info'
          ),
        ],
      }
      await setState(next)

      // Notify existing runner or inject it if needed
      chrome.tabs.sendMessage(activeTab.id, { type: 'RUN_ON_CURRENT_TAB' } satisfies RuntimeMessage).catch(async () => {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: activeTab.id! },
            files: ['content/runner.js'],
          })
          chrome.tabs.sendMessage(activeTab.id!, { type: 'RUN_ON_CURRENT_TAB' } satisfies RuntimeMessage).catch(() => {})
        } catch {
          // Ignore injection error
        }
      })

      sendResponse({ ok: true })
    })
    return true
  }

  if (message.type === 'GET_ACTIVE_PLAN') {
    ;(async () => {
      const data = await chrome.storage.session.get([SESSION_STATE_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      const state = (data[SESSION_STATE_KEY] as RunState | undefined) ?? INITIAL_STATE
      const plan = data[SESSION_PLAN_KEY] as FillPlan | undefined
      const targetTabId = data[SESSION_TAB_KEY] as number | undefined

      const isActive = [
        'starting',
        'filling',
        'waiting_login',
        'waiting_captcha',
        'waiting_otp',
        'waiting_payment',
        'needs_review',
      ].includes(state.status)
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
    enqueueStateTask(async () => {
      const prev = await getState()
      const mergedFieldResults = message.patch?.fieldResults
        ? { ...prev.fieldResults, ...message.patch.fieldResults }
        : prev.fieldResults
      const next: RunState = {
        ...prev,
        ...message.patch,
        fieldResults: mergedFieldResults,
        lastActionBn: message.patch?.lastActionBn ?? message.entry.messageBn,
        timeline: capTimeline([
          ...prev.timeline,
          makeEntry(message.entry.event, message.entry.messageBn, message.entry.messageEn, message.entry.level),
        ]),
      }

      if (next.status === 'completed') {
        await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
      }
      await setState(next)
      sendResponse({ ok: true })

      // Non-blocking backend progress update after state write
      if (next.taskId && !next.taskId.startsWith('demo-')) {
        const stored = await chrome.storage.session.get([SESSION_TOKEN_KEY, SESSION_API_KEY])
        const token = stored[SESSION_TOKEN_KEY] as string | undefined
        const apiBase = (stored[SESSION_API_KEY] as string | undefined) || 'http://localhost:5000/api'
        if (token) {
          fetch(`${apiBase.replace(/\/$/, '')}/fill-sessions/${encodeURIComponent(next.taskId)}/events`, {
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
            .then(async (resp) => {
              if (resp.status === 401) {
                await enqueueStateTask(async () => {
                  const latest = await getState()
                  const expired = narrateEvent({ type: 'SESSION_EXPIRED' })
                  await chrome.storage.session.remove([SESSION_TOKEN_KEY, SESSION_PLAN_KEY, SESSION_TAB_KEY])
                  await setState({
                    ...latest,
                    status: 'error',
                    errorKind: 'session_expired',
                    needsYou: null,
                    checkpointMessageBn: null,
                    lastActionBn: expired.messageBn,
                    timeline: capTimeline([
                      ...latest.timeline,
                      makeEntry(expired.event, expired.messageBn, expired.messageEn, expired.level),
                    ]),
                  })
                })
              }
            })
            .catch(() => {
              // Backend may be offline during local demo; keep extension running
            })
        }
      }
    })
    return true
  }

  if (message.type === 'CLAIM_RUN') {
    enqueueStateTask(async () => {
      const prev = await getState()
      const frameId = sender.frameId ?? 0
      if (prev.runId && prev.runId !== message.runId) {
        sendResponse({ ok: false, reason: 'runId_mismatch' })
        return
      }
      if (prev.claimedFrameId !== null && prev.claimedFrameId !== undefined && prev.claimedFrameId !== frameId) {
        sendResponse({ ok: false, claimedBy: prev.claimedFrameId })
        return
      }
      await setState({ ...prev, claimedFrameId: frameId })
      sendResponse({ ok: true, frameId })
    })
    return true
  }

  if (message.type === 'SCROLL_IFRAME_INTO_VIEW') {
    ;(async () => {
      const stored = await chrome.storage.session.get(SESSION_TAB_KEY)
      const tabId = stored[SESSION_TAB_KEY] as number | undefined
      if (tabId !== undefined) {
        chrome.tabs.sendMessage(tabId, { type: 'SCROLL_IFRAME_INTO_VIEW' } satisfies RuntimeMessage).catch(() => {})
      }
      sendResponse({ ok: true })
    })()
    return true
  }

  if (message.type === 'RUNNER_READY') {
    if (message.embedded && sender.tab?.id !== undefined) {
      chrome.tabs
        .sendMessage(sender.tab.id, {
          type: 'RUNNER_READY',
          url: message.url,
          embedded: true,
          frameId: sender.frameId ?? 0,
        } satisfies RuntimeMessage)
        .catch(() => {})
    }
    sendResponse({ ok: true })
    return false
  }

  if (message.type === 'AUTH_HANDOFF') {
    ;(async () => {
      const apiBase = validateApiBaseUrl(message.apiBaseUrl) || 'https://dishari-website.onrender.com/api'
      await chrome.storage.session.set({
        [SESSION_EXT_TOKEN_KEY]: message.token,
        [SESSION_EXT_USER_KEY]: message.user,
        [SESSION_EXT_API_KEY]: apiBase,
      })
      const auth = await getAuthState()
      chrome.runtime.sendMessage({ type: 'AUTH_STATE_UPDATED', auth } satisfies RuntimeMessage).catch(() => {})
      sendResponse({ ok: true, auth })
    })()
    return true
  }

  if (message.type === 'GET_AUTH_STATE') {
    getAuthState().then((auth) => sendResponse({ ok: true, auth }))
    return true
  }

  if (message.type === 'SIGN_OUT') {
    ;(async () => {
      const stored = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_API_KEY])
      const token = stored[SESSION_EXT_TOKEN_KEY] as string | undefined
      const apiBase = (stored[SESSION_EXT_API_KEY] as string | undefined) || 'https://dishari-website.onrender.com/api'
      if (token) {
        await fetch(`${apiBase}/auth/extension-logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {})
      }
      await clearAuthState()
      sendResponse({ ok: true })
    })()
    return true
  }

  if (message.type === 'CAPTURE_PAGE_SNAPSHOT') {
    ;(async () => {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
        if (!activeTab?.id) {
          sendResponse({ ok: false, error: 'No active tab' })
          return
        }
        const resp = await chrome.tabs
          .sendMessage(activeTab.id, { type: 'CAPTURE_PAGE_SNAPSHOT' } satisfies RuntimeMessage)
          .catch(() => null)
        if (resp?.ok && resp.snapshot) {
          sendResponse(resp)
          return
        }

        // Fallback for portals without content-script injection (e.g. epassport.gov.bd) using activeTab + scripting
        const results = await chrome.scripting.executeScript({
          target: { tabId: activeTab.id },
          func: () => {
            const MAX_BYTES = 6000
            const SENSITIVE_RE = /password|passwd|otp|pin|cvv|card|payment|captcha|recaptcha|security.?code/i
            const redact = (txt: string): string => {
              if (!txt) return ''
              return txt
                .replace(/(^|\D)(?:\d{10}|\d{13}|\d{17})(?=\D|$)/g, '$1[REDACTED_ID]')
                .replace(/(^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?=[^\u09E6-\u09EF]|$)/g, '$1[REDACTED_ID]')
                .replace(/(?:\+?8801|01)[3-9]\d{8}\b/g, '[REDACTED_PHONE]')
                .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
                .replace(/\b(roll|reg(?:istration)?|রোল|রেজিস্ট্রেশন)\s*[:#-]?\s*[0-9\u09E6-\u09EF]{4,12}\b/gi, '$1: [REDACTED]')
            }
            const isVis = (el: Element): boolean => {
              if ((el as HTMLElement).hidden) return false
              const st = window.getComputedStyle(el)
              return st.display !== 'none' && st.visibility !== 'hidden'
            }
            const getLabel = (el: Element): string => {
              const id = el.getAttribute('id')
              if (id) {
                const l = document.querySelector(`label[for="${CSS.escape(id)}"]`)
                if (l?.textContent) return l.textContent.trim()
              }
              const pl = el.closest('label')
              if (pl?.textContent) return pl.textContent.trim()
              return (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || id || '').trim()
            }

            let counter = 0
            const assignRef = (el: Element): string => {
              counter += 1
              const ref = `e${counter}`
              el.setAttribute('data-dishari-ref', ref)
              return ref
            }

            const headings: string[] = []
            document.querySelectorAll('h1, h2, h3').forEach((h) => {
              if (!isVis(h)) return
              const t = redact((h.textContent || '').replace(/\s+/g, ' ').trim())
              if (t && headings.length < 10) headings.push(t.slice(0, 120))
            })

            const stepEl = document.querySelector('.step-title, .active-step, [aria-current="step"], h2, h1')
            const stepHeading = stepEl?.textContent ? redact(stepEl.textContent.replace(/\s+/g, ' ').trim()).slice(0, 120) : undefined

            const fields: Array<any> = []
            document.querySelectorAll('input, select, textarea').forEach((el) => {
              if (!isVis(el)) return
              const label = getLabel(el)
              const tag = el.tagName.toLowerCase()
              const type = (el.getAttribute('type') || (tag === 'select' ? 'select' : tag)).toLowerCase()
              if (type === 'password' || type === 'hidden') return
              const meta = `${type} ${el.getAttribute('name') || ''} ${el.getAttribute('id') || ''} ${label}`
              if (SENSITIVE_RE.test(meta)) return
              const ref = assignRef(el)
              let filled = false
              if (tag === 'input') {
                const inp = el as HTMLInputElement
                filled = inp.type === 'checkbox' || inp.type === 'radio' ? inp.checked : Boolean(inp.value?.trim())
              } else if (tag === 'textarea') {
                filled = Boolean((el as HTMLTextAreaElement).value?.trim())
              } else if (tag === 'select') {
                filled = Boolean((el as HTMLSelectElement).value?.trim())
              }
              fields.push({
                ref,
                label: redact(label).slice(0, 100) || type,
                type,
                required: el.hasAttribute('required') || el.getAttribute('aria-required') === 'true',
                filled,
              })
            })

            const buttons: Array<any> = []
            document.querySelectorAll('button, input[type="submit"], input[type="button"], [role="button"]').forEach((el) => {
              if (!isVis(el) || buttons.length >= 25) return
              const raw = el.tagName.toLowerCase() === 'input' ? (el as HTMLInputElement).value : (el.textContent || '').replace(/\s+/g, ' ').trim()
              const text = redact(raw).slice(0, 70)
              if (!text) return
              buttons.push({ ref: assignRef(el), text })
            })

            const links: Array<any> = []
            document.querySelectorAll('a[href]').forEach((el) => {
              if (!isVis(el) || links.length >= 15) return
              const text = redact((el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 70)
              if (!text) return
              links.push({ ref: assignRef(el), text })
            })

            const messages: string[] = []
            document.querySelectorAll('[role="alert"], .alert, .error, .warning, .info, .help-text, .form-text').forEach((el) => {
              if (!isVis(el) || messages.length >= 15) return
              const text = redact((el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 160)
              if (text && !messages.includes(text)) messages.push(text)
            })

            let safeUrl = ''
            try {
              const u = new URL(window.location.href)
              safeUrl = `${u.origin}${u.pathname}`
            } catch {}

            const snap = {
              url: safeUrl,
              title: redact(document.title || '').slice(0, 140),
              ...(stepHeading ? { stepHeading } : {}),
              headings,
              fields,
              buttons,
              links,
              messages,
            }

            while (JSON.stringify(snap).length > MAX_BYTES) {
              if (snap.links.length > 0) snap.links.pop()
              else if (snap.messages.length > 0) snap.messages.pop()
              else if (snap.headings.length > 1) snap.headings.pop()
              else if (snap.buttons.length > 5) snap.buttons.pop()
              else if (snap.fields.length > 5) snap.fields.pop()
              else break
            }

            return snap
          },
        })

        const snapshot = results?.[0]?.result
        if (snapshot) {
          sendResponse({ ok: true, snapshot })
          return
        }
        sendResponse({ ok: false, error: 'Page snapshot unavailable on this tab' })
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Snapshot failed' })
      }
    })()
    return true
  }

  if (message.type === 'HIGHLIGHT_REF') {
    ;(async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab?.id) {
        sendResponse({ ok: false, error: 'No active tab' })
        return
      }
      const ok = await highlightRefOnTab(activeTab.id, message.ref)
      sendResponse(ok ? { ok: true } : { ok: false, error: 'Highlight failed' })
    })()
    return true
  }

  if (message.type === 'ASSISTANT_CHAT') {
    ;(async () => {
      const stored = await chrome.storage.session.get([SESSION_EXT_TOKEN_KEY, SESSION_EXT_API_KEY])
      const token = stored[SESSION_EXT_TOKEN_KEY] as string | undefined
      const apiBase = (stored[SESSION_EXT_API_KEY] as string | undefined) || 'https://dishari-website.onrender.com/api'
      if (!token) {
        sendResponse({ ok: false, status: 401, error: 'UNAUTHENTICATED' })
        return
      }
      try {
        const res = await fetch(`${apiBase}/assistant/chat`, {
          method: 'POST',
          credentials: 'omit',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            message: message.message,
            lang: message.lang,
            history: message.history,
            serviceSlug: message.serviceSlug,
            snapshot: message.snapshot,
          }),
        })
        if (res.status === 401) {
          await clearAuthState()
          sendResponse({ ok: false, status: 401, error: 'SESSION_EXPIRED' })
          return
        }
        const json = await res.json().catch(() => ({}))
        if (!res.ok) {
          sendResponse({ ok: false, status: res.status, error: json.error || 'Assistant error' })
          return
        }
        if (json.highlightRef) {
          const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
          if (activeTab?.id) {
            await highlightRefOnTab(activeTab.id, json.highlightRef)
          }
        }
        sendResponse({ ok: true, ...json })
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Network error' })
      }
    })()
    return true
  }

  if (message.type === 'LAUNCH_SERVICE_TAB') {
    ;(async () => {
      try {
        const { serviceSlug, portalUrl, taskId, fillToken, apiBaseUrl, plan } = message.payload
        if (!isAllowedPortalOrigin(serviceSlug, portalUrl) && !/^https:\/\/[a-z0-9.-]+\.gov\.bd(\/|$)/i.test(portalUrl)) {
          sendResponse({ ok: false, error: 'Disallowed portal URL' })
          return
        }
        const tab = await chrome.tabs.create({ url: portalUrl, active: true })
        if (tab.id !== undefined) {
          await chrome.storage.session.set({ [SESSION_TAB_KEY]: tab.id })
        }
        if (taskId && fillToken && plan && getMap(serviceSlug)) {
          await beginFillSession(serviceSlug, taskId, fillToken, plan, apiBaseUrl, false, false, 'tab', tab.id, false).catch(() => {})
        } else {
          const prev = await getState()
          await setState({
            ...prev,
            serviceSlug,
            taskId: taskId || null,
            status: 'idle',
            stepLabelBn: 'সহায়তা মোড প্রস্তুত',
          })
        }
        const showPanelHint = await openSidePanelWithFallback(tab.id, tab.windowId)
        sendResponse({ ok: true, tabId: tab.id, showPanelHint })
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : 'Failed to open portal tab' })
      }
    })()
    return true
  }

  if (message.type === 'FILL_BOARD_RESULT_FORM') {
    ;(async () => {
      const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
      if (!activeTab?.id) {
        sendResponse({ ok: false, error: 'No active tab' })
        return
      }
      const resp = await chrome.tabs.sendMessage(activeTab.id, message).catch(() => null)
      sendResponse(resp || { ok: false, error: 'Board portal tab not ready' })
    })()
    return true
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
          target: { tabId: activeTab.id, allFrames: true },
          func: () => {
            const frameLabel = window === window.top ? 'top' : window.location.pathname || 'iframe'
            const getLabel = (el: Element): string => {
              const id = el.id || ''
              if (id) {
                const lbl = document.querySelector(`label[for="${CSS.escape(id)}"]`)
                if (lbl) return (lbl.textContent || '').trim()
              }
              const parentLabel = el.closest('label')
              if (parentLabel) return (parentLabel.textContent || '').trim()
              return el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''
            }
            const getStepHeading = (el: Element): string => {
              const container = el.closest('section, fieldset, .step-panel, form') || document.body
              const heading = container?.querySelector('h1, h2, h3, legend')
              return (heading?.textContent || '').trim()
            }
            const isVis = (el: Element): boolean => {
              if (!(el instanceof HTMLElement)) return false
              const st = window.getComputedStyle(el)
              return st.display !== 'none' && st.visibility !== 'hidden' && el.offsetParent !== null
            }

            const els = Array.from(document.querySelectorAll('input, select, textarea'))
            const fields: Array<any> = []
            const seenGroups = new Set<string>()

            for (const el of els) {
              const id = el.id || ''
              const name = el.getAttribute('name') || ''
              const tag = el.tagName.toLowerCase()
              const type = (el.getAttribute('type') || tag).toLowerCase()
              if (type === 'hidden') continue

              if ((type === 'radio' || type === 'checkbox') && name) {
                const groupKey = `${type}:${name}`
                if (seenGroups.has(groupKey)) continue
                seenGroups.add(groupKey)
                const groupEls = Array.from(
                  document.querySelectorAll(`input[type="${type}"][name="${CSS.escape(name)}"]`)
                )
                fields.push({
                  tag,
                  type,
                  id,
                  name,
                  label: getLabel(el) || name,
                  selector: `input[name="${name}"]`,
                  required: groupEls.some((g) => g.hasAttribute('required')),
                  readonly: false,
                  visible: groupEls.some((g) => isVis(g)),
                  stepHeading: getStepHeading(el),
                  frame: frameLabel,
                  options: groupEls.map((g) => ({
                    value: g.getAttribute('value') || '',
                    text: getLabel(g),
                  })),
                })
                continue
              }

              const selector = id ? `#${id}` : name ? `${tag}[name="${name}"]` : tag
              const item: any = {
                tag,
                type,
                id,
                name,
                label: getLabel(el),
                selector,
                required: el.hasAttribute('required'),
                maxlength: el.hasAttribute('maxlength') ? Number(el.getAttribute('maxlength')) : null,
                pattern: el.getAttribute('pattern'),
                readonly: el.hasAttribute('readonly'),
                visible: isVis(el),
                stepHeading: getStepHeading(el),
                frame: frameLabel,
              }
              if (el instanceof HTMLSelectElement) {
                item.options = Array.from(el.options).map((o) => ({
                  value: o.value,
                  text: o.text.trim(),
                }))
              }
              fields.push(item)
            }
            return fields
          },
        })
        const fields = results.flatMap((r) => r.result ?? [])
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

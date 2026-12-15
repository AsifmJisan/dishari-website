import { useEffect, useMemo, useRef, useState } from 'react'
import { formatNumber } from '../lib/format'
import type { DumpedFieldInfo, ExtensionAuthState, RunState, RuntimeMessage } from '../types/messages'
import { selectPanelView } from './state'
import { safeClick } from '../lib/safeClick'
import { SignInGate } from './SignInGate'
import { AiGuidePanel } from './AiGuidePanel'
import { MarksheetPanel } from './MarksheetPanel'
import { LockerCopyCard } from './LockerCopyCard'
import dishariMark from './assets/dishari_mark.svg'
import mascotHead from './assets/jonobondhu_head.svg'

const DISHARI_WEB_BASE = 'https://dishari-website.vercel.app'
const DISHARI_SERVICES_URL = `${DISHARI_WEB_BASE}/services`
const DISHARI_DASHBOARD_URL = `${DISHARI_WEB_BASE}/dashboard?tab=applications`

function getPreviewState(): RunState | null {
  if (typeof window === 'undefined') return null
  const preview = new URLSearchParams(window.location.search).get('preview')
  if (!preview) return null

  const base: RunState = {
    status: 'idle',
    serviceSlug: 'birth-registration',
    taskId: 'preview-1',
    currentStepIndex: 2,
    totalSteps: 4,
    stepLabelBn: 'শিশুর তথ্য',
    lastActionBn: 'এখন শিশুর নাম (বাংলা) বসানো হচ্ছে…',
    checkpointMessageBn: null,
    trackingNumber: null,
    filledCount: 14,
    totalFieldCount: 16,
    fieldResults: {
      'office.division': { status: 'filled', labelBn: 'বিভাগ', step: 'office' },
      'child.nameBn': { status: 'filled', labelBn: 'শিশুর নাম (বাংলা)', step: 'child' },
      'child.dob': { status: 'failed', labelBn: 'জন্ম তারিখ', selector: '#dob', step: 'child' },
    },
    timeline: [
      { id: 't1', timestamp: '১২:০০', event: 'STEP_DONE', messageBn: 'ধাপ ১ সম্পন্ন হয়েছে', messageEn: 'Step 1 done', level: 'success' },
      { id: 't2', timestamp: '১২:০১', event: 'FILLING_FIELD', messageBn: 'এখন শিশুর নাম (বাংলা) বসানো হচ্ছে…', messageEn: 'Filling child name', level: 'info' },
    ],
  }

  if (preview === 'running') return { ...base, status: 'filling' }
  if (preview === 'needs_you_captcha') {
    return {
      ...base,
      status: 'waiting_captcha',
      needsYou: { kind: 'captcha', messageBn: 'আপনার কাজ: ক্যাপচা লিখুন। লেখা হলে আমি নিজেই চালিয়ে যাব।' },
    }
  }
  if (preview === 'needs_you_choice') {
    return {
      ...base,
      status: 'waiting_captcha',
      needsYou: {
        kind: 'choice',
        fieldFrom: 'office.officeName',
        messageBn: 'আপনার কাজ: নিচের সঠিক নিবন্ধন কার্যালয়টি বেছে নিন।',
        candidates: ['ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-১)', 'ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-২)'],
      },
    }
  }
  if (preview === 'review') return { ...base, status: 'needs_review' }
  if (preview === 'done') return { ...base, status: 'completed', trackingNumber: 'BDRIS-2026-465162' }
  if (preview === 'session_expired') return { ...base, status: 'error', errorKind: 'session_expired' }
  if (preview === 'tab_closed') return { ...base, status: 'error', errorKind: 'tab_closed' }
  return null
}

export default function App() {
  const previewState = getPreviewState()
  const [auth, setAuth] = useState<ExtensionAuthState>(() => ({
    authenticated: Boolean(previewState),
    user: previewState ? { id: 1, full_name: 'Preview' } : null,
    apiBaseUrl: 'https://dishari-website.onrender.com/api',
  }))
  const [guideLang, setGuideLang] = useState<'bn' | 'en'>('bn')
  const [onMarksheetTab, setOnMarksheetTab] = useState(false)
  const [tabServiceSlug, setTabServiceSlug] = useState<string | null>(null)
  const [state, setState] = useState<RunState | null>(() => previewState)
  const [gearOpen, setGearOpen] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [hasBnVoice, setHasBnVoice] = useState(false)
  const [devMode, setDevMode] = useState(false)
  const [dumpedFields, setDumpedFields] = useState<DumpedFieldInfo[] | null>(null)
  const [dumpError, setDumpError] = useState<string | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [onSupportedFormTab, setOnSupportedFormTab] = useState(false)
  const [fillTabError, setFillTabError] = useState<string | null>(null)
  const lastSpokenRef = useRef<string>('')

  const view = useMemo(() => selectPanelView(state), [state])

  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
      chrome.runtime.sendMessage({ type: 'GET_AUTH_STATE' } satisfies RuntimeMessage, (res) => {
        if (res?.auth) setAuth(res.auth as ExtensionAuthState)
      })
      chrome.runtime.sendMessage({ type: 'GET_STATE' } satisfies RuntimeMessage, (res) => {
        if (res?.state) setState(res.state as RunState)
      })

      const listener = (msg: RuntimeMessage) => {
        if (msg.type === 'STATE_UPDATED') {
          setState(msg.state)
        } else if (msg.type === 'AUTH_STATE_UPDATED') {
          setAuth(msg.auth)
        }
      }
      chrome.runtime.onMessage.addListener(listener)

      const checkActiveTab = () => {
        chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
          const url = tabs?.[0]?.url || ''
          setOnSupportedFormTab(url.includes('bdris.gov.bd') || url.includes('/mock/bdris'))
          setOnMarksheetTab(url.includes('educationboardresults.gov.bd'))
          if (url.includes('epassport.gov.bd')) setTabServiceSlug('passport')
          else if (url.includes('bdris.gov.bd')) setTabServiceSlug('birth-registration')
          else if (url.includes('nidw.gov.bd')) setTabServiceSlug('nid-correction')
          else if (url.includes('educationboardresults.gov.bd')) setTabServiceSlug('ssc-hsc-marksheet')
          else if (url.includes('pcc.police.gov.bd')) setTabServiceSlug('police-clearance')
          else if (url.includes('incometax.gov.bd')) setTabServiceSlug('tin-certificate')
          else if (url.includes('etaxnbr.gov.bd')) setTabServiceSlug('tax-return')
          else if (url.includes('bsp.brta.gov.bd')) setTabServiceSlug('driving-license')
          else if (url.includes('mutation.land.gov.bd')) setTabServiceSlug('land-mutation')
          else if (url.includes('eporcha.gov.bd')) setTabServiceSlug('land-khatian')
          else if (url.includes('ldtax.gov.bd')) setTabServiceSlug('land-tax')
          else setTabServiceSlug(null)
        })
      }
      checkActiveTab()
      chrome.tabs?.onActivated?.addListener(checkActiveTab)
      chrome.tabs?.onUpdated?.addListener(checkActiveTab)

      return () => {
        chrome.runtime.onMessage.removeListener(listener)
        chrome.tabs?.onActivated?.removeListener(checkActiveTab)
        chrome.tabs?.onUpdated?.removeListener(checkActiveTab)
      }
    }
  }, [])

  // Detect bn-BD speech synthesis voice availability
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setHasBnVoice(false)
      return
    }
    const checkVoices = () => {
      const voices = window.speechSynthesis.getVoices()
      setHasBnVoice(voices.some((v) => v.lang.toLowerCase().startsWith('bn')))
    }
    checkVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', checkVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', checkVoices)
    }
  }, [])

  // Speak only current-action sentence and needs-you banners
  useEffect(() => {
    if (!voiceEnabled || !hasBnVoice || !('speechSynthesis' in window)) return
    let textToSpeak = ''
    if (view.screen === 'needs_you' && view.needsYou?.messageBn) {
      textToSpeak = view.needsYou.messageBn
    } else if (view.screen === 'running' && view.lastActionBn) {
      textToSpeak = view.lastActionBn
    }
    if (!textToSpeak || textToSpeak === lastSpokenRef.current) return
    lastSpokenRef.current = textToSpeak
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(textToSpeak)
    utter.lang = 'bn-BD'
    utter.rate = 0.95
    window.speechSynthesis.speak(utter)
  }, [voiceEnabled, hasBnVoice, view.screen, view.lastActionBn, view.needsYou])

  const openUrl = (url: string) => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url })
    } else {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      setCopiedKey('error')
    }
  }

  const handleStop = () => {
    chrome.runtime?.sendMessage({ type: 'STOP_RUN' } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleResume = () => {
    chrome.runtime?.sendMessage({ type: 'RESUME_RUN' } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleSelectChoice = (fieldFrom: string, choice: string) => {
    chrome.runtime?.sendMessage({ type: 'RESOLVE_CHOICE', fieldFrom, choice } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleHighlightField = (selector?: string) => {
    if (!selector) return
    chrome.runtime?.sendMessage({ type: 'HIGHLIGHT_FIELD', selector } satisfies RuntimeMessage)
  }

  const handleResetAndOpen = (url: string) => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
      chrome.runtime.sendMessage({ type: 'RESET_TO_IDLE' } satisfies RuntimeMessage, (res) => {
        if (res?.state) setState(res.state as RunState)
      })
    } else {
      setState(null)
    }
    openUrl(url)
  }

  const handleToggleDryRun = () => {
    chrome.runtime?.sendMessage({ type: 'SET_DRY_RUN', dryRun: !view.dryRun } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleStartDemo = () => {
    setGearOpen(false)
    chrome.runtime?.sendMessage({ type: 'START_DEMO_FILL', dryRun: view.dryRun } satisfies RuntimeMessage)
  }

  const handleFillCurrentTab = () => {
    setFillTabError(null)
    chrome.runtime?.sendMessage({ type: 'FILL_CURRENT_TAB' } satisfies RuntimeMessage, (res) => {
      if (res && !res.ok) {
        setFillTabError(res.error || 'ফর্ম পূরণ শুরু করা যায়নি।')
      }
    })
  }

  const handleDumpFields = () => {
    setDumpError(null)
    chrome.runtime?.sendMessage({ type: 'DUMP_ACTIVE_TAB_FIELDS' } satisfies RuntimeMessage, (res) => {
      if (!res?.ok) {
        setDumpError(res?.error || 'ফর্মের ঘর পড়া যায়নি')
        return
      }
      setDumpedFields(res.fields as DumpedFieldInfo[])
    })
  }

  const handleToggleEnv = () => {
    const nextEnv = (state?.envOverride ?? 'mock') === 'mock' ? 'live' : 'mock'
    chrome.runtime?.sendMessage({ type: 'SET_ENV_OVERRIDE', env: nextEnv } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleSaveBlankSnapshot = () => {
    setDumpError(null)
    chrome.runtime?.sendMessage({ type: 'SAVE_BLANK_SNAPSHOT' } satisfies RuntimeMessage, (res) => {
      if (!res?.ok || !res.html) {
        setDumpError(res?.error || 'স্ন্যাপশট সেভ করা যায়নি')
        return
      }
      const blob = new Blob([res.html], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = res.filename || 'blank-snapshot.html'
      safeClick(a, 'menu')
      URL.revokeObjectURL(url)
    })
  }

  const handleCopyDiagnostics = async () => {
    const payload = view.fieldResults.map((f) => ({
      fieldFrom: f.key,
      status: f.status,
      reasonCode: f.reasonCode ?? null,
      selector: f.selector ?? null,
      durationMs: f.durationMs ?? null,
      step: f.step ?? null,
    }))
    await copyText('diag', JSON.stringify(payload, null, 2))
  }

  const handleSignOut = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
      chrome.runtime.sendMessage({ type: 'SIGN_OUT' } satisfies RuntimeMessage, () => {
        setAuth((prev) => ({ ...prev, authenticated: false, user: null }))
      })
    } else {
      setAuth((prev) => ({ ...prev, authenticated: false, user: null }))
    }
  }

  if (!auth.authenticated) {
    return (
      <SignInGate
        apiBaseUrl={auth.apiBaseUrl}
        onSignedIn={({ token, expiresAt, user, apiBaseUrl }) => {
          const resolvedApi = apiBaseUrl || auth.apiBaseUrl
          if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
            chrome.runtime.sendMessage(
              { type: 'AUTH_HANDOFF', token, expiresAt, user, apiBaseUrl: resolvedApi } satisfies RuntimeMessage,
              (res) => {
                if (res?.auth) setAuth(res.auth as ExtensionAuthState)
                else setAuth({ authenticated: true, user, apiBaseUrl: resolvedApi })
              }
            )
          } else {
            setAuth({ authenticated: true, user, apiBaseUrl: resolvedApi })
          }
        }}
      />
    )
  }

  return (
    <div className="panel-shell">
      <header className="panel-header">
        <div className="panel-brand">
          <img src={dishariMark} alt="দিশারী" className="panel-brand-logo" />
          <h1 className="panel-brand-title">দিশারী সহকারী</h1>
        </div>
        <div className="header-actions">
          <button type="button" onClick={handleSignOut} className="btn-signout">
            সাইন আউট
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="সেটিংস"
            aria-expanded={gearOpen}
            onClick={() => setGearOpen((prev) => !prev)}
          >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
        </div>

        {gearOpen && (
          <div className="gear-popover" role="dialog" aria-label="সেটিংস মেনু">
            <div className="popover-row">
              <span className="popover-label">ভয়েস</span>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', minWidth: '110px' }}
                disabled={!hasBnVoice}
                onClick={() => setVoiceEnabled((v) => !v)}
              >
                {voiceEnabled ? 'চালু আছে' : 'বন্ধ আছে'}
              </button>
            </div>
            {!hasBnVoice && (
              <p className="popover-hint">এই ব্রাউজারে বাংলা ভয়েস পাওয়া যায়নি, তাই ভয়েস বন্ধ আছে।</p>
            )}

            <div className="popover-row">
              <span className="popover-label">টেস্ট মোড (জমা ছাড়া)</span>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', minWidth: '110px' }}
                onClick={handleToggleDryRun}
              >
                {view.dryRun ? 'চালু' : 'বন্ধ'}
              </button>
            </div>

            <button type="button" className="btn-secondary" onClick={handleCopyDiagnostics}>
              {copiedKey === 'diag' ? 'ডায়াগনস্টিক কপি হয়েছে' : 'ডায়াগনস্টিক কপি করুন'}
            </button>

            <div className="popover-row">
              <span className="popover-label">ডেভেলপার মোড</span>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', minWidth: '110px' }}
                onClick={() => setDevMode((d) => !d)}
              >
                {devMode ? 'চালু' : 'বন্ধ'}
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="panel-main">
        {(state?.serviceSlug === 'ssc-hsc-marksheet' || onMarksheetTab) && (
          <MarksheetPanel lang={guideLang} onSessionExpired={handleSignOut} />
        )}
        <LockerCopyCard
          serviceSlug={state?.serviceSlug ?? tabServiceSlug}
          lang={guideLang}
          onSessionExpired={handleSignOut}
        />
        <AiGuidePanel
          serviceSlug={state?.serviceSlug ?? tabServiceSlug}
          lang={guideLang}
          onToggleLang={() => setGuideLang((l) => (l === 'bn' ? 'en' : 'bn'))}
          voiceEnabled={voiceEnabled}
          hasBnVoice={hasBnVoice}
          onSessionExpired={handleSignOut}
        />
        {view.screen === 'idle' && (
          <>
            <section className="card">
              <p className="text-lead">
                সরকারি ফর্ম আমি পূরণ করে দেব। আপনি শুধু ক্যাপচা, ফি আর শেষে জমা দেবেন।
              </p>
              {onSupportedFormTab && (
                <button type="button" className="btn-primary" onClick={handleFillCurrentTab}>
                  এই ফর্মটি পূরণ করুন
                </button>
              )}
              {fillTabError && <p className="card-warn">{fillTabError}</p>}
              <button
                type="button"
                className={onSupportedFormTab ? 'btn-secondary' : 'btn-primary'}
                onClick={() => openUrl(DISHARI_SERVICES_URL)}
              >
                দিশারীতে সেবা বেছে নিন
              </button>
            </section>

            <section aria-label="সমর্থিত সেবাসমূহ">
              <p className="text-secondary" style={{ marginBottom: '8px' }}>
                সমর্থিত সেবা
              </p>
              <div className="service-card">
                <div>
                  <div>জন্ম নিবন্ধন</div>
                  <div className="text-secondary">নতুন আবেদন (BDRIS)</div>
                </div>
                <span className="service-badge">এখন চালু</span>
              </div>
            </section>
          </>
        )}

        {view.screen === 'running' && (
          <>
            <section className="card" aria-live="polite">
              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={view.progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="progress-fill" style={{ width: `${view.progressPercent}%` }} />
              </div>
              <p className="text-secondary">
                ধাপ {formatNumber(view.stepIndex, 'bn')}/{formatNumber(view.totalSteps, 'bn')} · {view.stepLabelBn}
              </p>
              <div className="action-hero">
                <img src={mascotHead} alt="" className="mascot-head" />
                <p className="text-lead">{view.lastActionBn}</p>
              </div>
              <p className="text-secondary">
                {formatNumber(view.filledCount, 'bn')}টি পূরণ · {formatNumber(view.unfilledCount, 'bn')}টি আপনার
              </p>
              <button type="button" className="btn-secondary" onClick={handleStop}>
                থামান
              </button>
            </section>

            <details className="details-box">
              <summary className="details-summary">বিস্তারিত দেখুন</summary>
              <ul className="step-list" aria-label="ধাপসমূহ">
                {view.steps.map((s) => (
                  <li key={s.id} className={`step-row ${s.status === 'active' ? 'step-row-active' : ''}`}>
                    <span>
                      {formatNumber(s.stepNumber, 'bn')}। {s.titleBn}
                    </span>
                    <span className="text-secondary">
                      {s.status === 'done' ? 'সম্পন্ন' : s.status === 'active' ? 'চলছে' : 'অপেক্ষায়'}
                    </span>
                  </li>
                ))}
              </ul>
              {view.timeline.length > 0 && (
                <ul className="timeline-list" aria-label="কার্যবিবরণী">
                  {view.timeline.slice(-15).map((t) => (
                    <li
                      key={t.id}
                      className={`timeline-item ${
                        t.level === 'success'
                          ? 'timeline-item-success'
                          : t.level === 'warning' || t.level === 'error'
                            ? 'timeline-item-warning'
                            : ''
                      }`}
                    >
                      <div>{t.messageBn}</div>
                      <div className="text-secondary">{t.timestamp}</div>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          </>
        )}

        {view.screen === 'needs_you' && view.needsYou && (
          <section className="card-signal" role="alert" aria-live="assertive">
            <div className="action-hero">
              <img src={mascotHead} alt="" className="mascot-head" />
              <p className="text-lead">{view.needsYou.messageBn}</p>
            </div>

            {view.needsYou.kind === 'choice' && view.needsYou.candidates && view.needsYou.fieldFrom && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {view.needsYou.candidates.map((cand) => (
                  <button
                    key={cand}
                    type="button"
                    className="btn-primary"
                    onClick={() => handleSelectChoice(view.needsYou!.fieldFrom!, cand)}
                  >
                    {cand}
                  </button>
                ))}
              </div>
            )}

            {view.needsYou.kind === 'field' && view.needsYou.value && (
              <div className="field-row">
                <span>{view.needsYou.value}</span>
                <button
                  type="button"
                  className="btn-inline"
                  onClick={() => copyText('needs-field', view.needsYou!.value!)}
                >
                  {copiedKey === 'needs-field' ? 'কপি হয়েছে' : 'কপি করুন'}
                </button>
              </div>
            )}

            <button type="button" className="btn-primary" onClick={handleResume}>
              চালিয়ে যান
            </button>
            <button type="button" className="btn-secondary" onClick={handleStop}>
              থামান
            </button>
          </section>
        )}

        {view.screen === 'review' && (
          <section className="card" aria-live="polite">
            <p className="text-lead">সব ঠিক থাকলে ফর্মের ‘জমা দিন’ বোতাম আপনি নিজে চাপুন।</p>
            <p className="text-secondary">
              {formatNumber(view.filledFields.length || view.filledCount, 'bn')}টি ঘর পূরণ হয়েছে
              {view.attentionFields.length > 0
                ? ` · ${formatNumber(view.attentionFields.length, 'bn')}টি ঘরে আপনার সাহায্য দরকার`
                : ''}
            </p>

            {view.attentionFields.length > 0 && (
              <div>
                <p className="text-secondary" style={{ marginBottom: '6px' }}>
                  আপনার দেখার জন্য
                </p>
                <ul className="field-list">
                  {view.attentionFields.map((f) => (
                    <li key={f.key} className="field-row">
                      <span>{f.labelBn}</span>
                      {f.selector && (
                        <button
                          type="button"
                          className="btn-inline"
                          onClick={() => handleHighlightField(f.selector)}
                        >
                          ঘরটি দেখান
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {view.filledFields.length > 0 && (
              <details className="details-box">
                <summary className="details-summary">
                  পূরণ করা ঘর ({formatNumber(view.filledFields.length, 'bn')}টি)
                </summary>
                <ul className="field-list">
                  {view.filledFields.map((f) => (
                    <li key={f.key} className="field-row">
                      <span>{f.labelBn}</span>
                      <span className="text-secondary">পূরণ হয়েছে</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <button type="button" className="btn-secondary" onClick={handleStop}>
              থামান
            </button>
          </section>
        )}

        {view.screen === 'done' && (
          <section className="card" aria-live="polite">
            <p className="text-lead">আবেদন সম্পন্ন হয়েছে</p>
            {view.trackingNumber && (
              <>
                <div className="tracking-box">{view.trackingNumber}</div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => copyText('tracking', view.trackingNumber!)}
                >
                  {copiedKey === 'tracking' ? 'কপি হয়েছে' : 'কপি করুন'}
                </button>
              </>
            )}
            <button type="button" className="btn-primary" onClick={() => handleResetAndOpen(DISHARI_DASHBOARD_URL)}>
              দিশারী ড্যাশবোর্ডে দেখুন
            </button>
          </section>
        )}

        {view.screen === 'stopped_error' && (
          <section className="card" role="alert" aria-live="assertive">
            <p className="text-lead">{view.errorMessageBn}</p>
            <button type="button" className="btn-primary" onClick={() => handleResetAndOpen(DISHARI_SERVICES_URL)}>
              দিশারীতে সেবা বেছে নিন
            </button>
          </section>
        )}

        {devMode && (
          <section className="card" aria-label="ডেভেলপার টুলস">
            <p className="text-secondary">ডেভেলপার টুলস</p>
            <label className="popover-row" style={{ cursor: 'pointer' }}>
              <span className="popover-label">পরবর্তী ধাপ আমি নিজে চাপব</span>
              <input
                type="checkbox"
                checked={state?.autoNext === false}
                onChange={(e) =>
                  chrome.runtime?.sendMessage({ type: 'SET_AUTO_NEXT', autoNext: !e.target.checked } satisfies RuntimeMessage)
                }
              />
            </label>
            <label className="popover-row" style={{ cursor: 'pointer' }}>
              <span className="popover-label">ধীর গতিতে দেখান (ডেমো)</span>
              <input
                type="checkbox"
                checked={state?.demoSpeed !== false}
                onChange={(e) =>
                  chrome.runtime?.sendMessage({ type: 'SET_DEMO_SPEED', demoSpeed: e.target.checked } satisfies RuntimeMessage)
                }
              />
            </label>
            <div className="popover-row">
              <span className="popover-label">পরিবেশ (env)</span>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', minWidth: '110px' }}
                onClick={handleToggleEnv}
              >
                {(state?.envOverride ?? 'mock') === 'live' ? 'live (bdris.gov.bd)' : 'mock (লোকাল)'}
              </button>
            </div>
            <button type="button" className="btn-secondary" onClick={handleStartDemo}>
              মক ডেমো ফর্ম শুরু করুন
            </button>
            <button type="button" className="btn-secondary" onClick={handleDumpFields}>
              এই পেজের ফর্ম ঘর দেখুন
            </button>
            <button type="button" className="btn-secondary" onClick={handleSaveBlankSnapshot}>
              ফাঁকা পেজ স্ন্যাপশট সেভ করুন
            </button>
            {view.fieldResults.length > 0 && (
              <details className="details-box">
                <summary className="details-summary">
                  ফিল্ড ডায়াগনস্টিকস ({formatNumber(view.fieldResults.length, 'bn')})
                </summary>
                <ul className="field-list">
                  {view.fieldResults.map((f) => (
                    <li key={f.key} className="field-row" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                      <div>
                        {f.key} — {f.status}
                        {f.reasonCode ? ` (${f.reasonCode})` : ''}
                      </div>
                      <div className="text-secondary" style={{ fontSize: '13px' }}>
                        {f.step || '-'} · {f.selector || '-'} · {f.durationMs ?? 0}ms
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {dumpError && <p className="card-warn">{dumpError}</p>}
            {dumpedFields && (
              <pre style={{ margin: 0, fontSize: '12px', overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(dumpedFields, null, 2)}
              </pre>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

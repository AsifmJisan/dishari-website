import { useEffect, useRef, useState } from 'react'
import type { DumpedFieldInfo, RunState, RuntimeMessage } from '../types/messages'

const STEP_TITLES_BN = [
  'ঠিকানা ও অফিস',
  'শিশুর তথ্য',
  'মাতা-পিতার তথ্য',
  'কাগজপত্র ও পর্যালোচনা',
]

export default function App() {
  const [state, setState] = useState<RunState | null>(null)
  const [speakEnabled, setSpeakEnabled] = useState(false)
  const [dumpedFields, setDumpedFields] = useState<DumpedFieldInfo[] | null>(null)
  const [dumpError, setDumpError] = useState<string | null>(null)
  const lastSpokenIdRef = useRef<string | null>(null)

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_STATE' } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })

    const listener = (msg: RuntimeMessage) => {
      if (msg.type === 'STATE_UPDATED') {
        setState(msg.state)
      }
    }
    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [])

  useEffect(() => {
    if (!speakEnabled || !state || state.timeline.length === 0) return
    const latest = state.timeline[state.timeline.length - 1]
    if (!latest || latest.id === lastSpokenIdRef.current) return
    lastSpokenIdRef.current = latest.id

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(latest.messageBn)
      utterance.lang = 'bn-BD'
      utterance.rate = 0.98
      window.speechSynthesis.speak(utterance)
    }
  }, [speakEnabled, state])

  const handleStop = () => {
    chrome.runtime.sendMessage({ type: 'STOP_RUN' } satisfies RuntimeMessage, (res) => {
      if (res?.state) setState(res.state as RunState)
    })
  }

  const handleDemoStart = () => {
    chrome.runtime.sendMessage({ type: 'START_DEMO_FILL' } satisfies RuntimeMessage)
  }

  const handleDumpFields = () => {
    setDumpError(null)
    chrome.runtime.sendMessage(
      { type: 'DUMP_ACTIVE_TAB_FIELDS' } satisfies RuntimeMessage,
      (res: { ok?: boolean; fields?: DumpedFieldInfo[]; error?: string } | undefined) => {
        if (!res?.ok) {
          setDumpError(res?.error || 'Could not inspect active tab')
          return
        }
        setDumpedFields(res.fields || [])
      }
    )
  }

  const isActive =
    state &&
    ['starting', 'filling', 'waiting_captcha', 'waiting_otp', 'waiting_payment', 'needs_review'].includes(
      state.status
    )

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, minHeight: '100vh' }}>
      {/* Header */}
      <header
        style={{
          background: '#006A4E',
          color: '#ffffff',
          padding: '12px 14px',
          borderBottom: '3px solid #004D38',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 11, opacity: 0.85, letterSpacing: 0.5 }}>DISHARI AUTOFILL</div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>জনবন্ধু ফর্ম সহকারী</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            onClick={() => setSpeakEnabled((v) => !v)}
            style={{
              background: speakEnabled ? '#ffffff' : 'rgba(255,255,255,0.16)',
              color: speakEnabled ? '#006A4E' : '#ffffff',
              border: '1px solid rgba(255,255,255,0.4)',
              padding: '6px 10px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            title="বাংলায় ভয়েস নির্দেশনা চালু/বন্ধ করুন"
          >
            {speakEnabled ? 'ভয়েস চালু' : 'ভয়েস বন্ধ'}
          </button>
          {isActive && (
            <button
              type="button"
              onClick={handleStop}
              style={{
                background: '#dc2626',
                color: '#ffffff',
                border: '1px solid #991b1b',
                padding: '6px 10px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              থামান
            </button>
          )}
        </div>
      </header>

      {/* Progress Stepper */}
      <section style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 8 }}>
          অগ্রগতি ({state?.currentStepIndex ?? 0}/{state?.totalSteps ?? 4})
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {STEP_TITLES_BN.map((title, idx) => {
            const stepNum = idx + 1
            const current = state?.currentStepIndex ?? 0
            const done = current > stepNum || state?.status === 'completed'
            const active = current === stepNum && state?.status !== 'idle'
            return (
              <div
                key={title}
                style={{
                  padding: '6px 4px',
                  textAlign: 'center',
                  fontSize: 11,
                  fontWeight: active || done ? 700 : 500,
                  background: done ? '#ecfdf5' : active ? '#eff6ff' : '#f8fafc',
                  border: `1px solid ${done ? '#10b981' : active ? '#3b82f6' : '#e2e8f0'}`,
                  color: done ? '#065f46' : active ? '#1d4ed8' : '#64748b',
                }}
              >
                {stepNum}. {title}
              </div>
            )
          })}
        </div>
      </section>

      {/* Checkpoint Banner */}
      {state?.checkpointMessageBn && (
        <section
          style={{
            background: '#fffbeb',
            border: '2px solid #f59e0b',
            padding: 12,
            color: '#92400e',
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>
            আপনার কাজ প্রয়োজন
          </div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{state.checkpointMessageBn}</div>
        </section>
      )}

      {/* Timeline */}
      <section
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          padding: 12,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>কাজের বিবরণ</div>
        {!state || state.timeline.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5 }}>
              দিশারী ওয়েবসাইট থেকে যেকোনো সেবায় গিয়ে <strong>&ldquo;অটো-ফিল শুরু করুন&rdquo;</strong> চাপুন।
              আমি ধাপে ধাপে ফর্ম পূরণ করে দেব।
            </div>
            <button
              type="button"
              onClick={handleDemoStart}
              style={{
                background: '#006A4E',
                color: '#ffffff',
                border: '1px solid #004D38',
                padding: '8px 12px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                alignSelf: 'flex-start',
              }}
            >
              মক ফর্ম ডেমো চালান (BDRIS Mock)
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {state.timeline.map((item) => (
              <div
                key={item.id}
                style={{
                  borderLeft: `3px solid ${
                    item.level === 'success'
                      ? '#10b981'
                      : item.level === 'warning'
                        ? '#f59e0b'
                        : item.level === 'error'
                          ? '#ef4444'
                          : '#006A4E'
                  }`,
                  paddingLeft: 8,
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 600 }}>{item.messageBn}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{item.timestamp}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Dev-mode Form Inspector */}
      <details style={{ background: '#ffffff', border: '1px solid #e2e8f0', padding: 10 }}>
        <summary style={{ fontSize: 12, fontWeight: 700, cursor: 'pointer', color: '#334155' }}>
          Dev Tools (Live Form Inspector)
        </summary>
        <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            onClick={handleDumpFields}
            style={{
              background: '#0f172a',
              color: '#ffffff',
              border: '1px solid #0f172a',
              padding: '7px 10px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              alignSelf: 'flex-start',
            }}
          >
            Dump this page&apos;s form fields
          </button>
          {dumpError && <div style={{ fontSize: 11, color: '#dc2626' }}>{dumpError}</div>}
          {dumpedFields && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 700 }}>{dumpedFields.length} fields found</span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard?.writeText(JSON.stringify(dumpedFields, null, 2))}
                  style={{ fontSize: 11, padding: '3px 8px', cursor: 'pointer' }}
                >
                  Copy JSON
                </button>
              </div>
              <pre
                style={{
                  margin: 0,
                  maxHeight: 180,
                  overflow: 'auto',
                  fontSize: 10,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  padding: 6,
                }}
              >
                {JSON.stringify(dumpedFields, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </details>
    </div>
  )
}

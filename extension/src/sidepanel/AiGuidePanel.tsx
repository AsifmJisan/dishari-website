import React, { useEffect, useRef, useState } from 'react'
import type { PageSnapshot, RuntimeMessage } from '../types/messages'

interface ChatEntry {
  role: 'user' | 'assistant'
  text: string
  highlightRef?: string
}

export interface AiGuidePanelProps {
  serviceSlug: string | null
  lang: 'bn' | 'en'
  onToggleLang: () => void
  voiceEnabled: boolean
  hasBnVoice: boolean
  onSessionExpired: () => void
}

export function AiGuidePanel({
  serviceSlug,
  lang,
  onToggleLang,
  voiceEnabled,
  hasBnVoice,
  onSessionExpired,
}: AiGuidePanelProps) {
  const isBn = lang === 'bn'
  const [messages, setMessages] = useState<ChatEntry[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const debounceTimerRef = useRef<number | null>(null)
  const lastStepKeyRef = useRef<string>('')
  const threadEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const captureSnapshot = (): Promise<{ snapshot: PageSnapshot | null; error?: string }> => {
    return new Promise((resolve) => {
      if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
        resolve({ snapshot: null, error: 'Extension runtime unavailable' })
        return
      }
      chrome.runtime.sendMessage({ type: 'CAPTURE_PAGE_SNAPSHOT' } satisfies RuntimeMessage, (res) => {
        if (res?.ok && res.snapshot) resolve({ snapshot: res.snapshot as PageSnapshot })
        else resolve({ snapshot: null, error: res?.error })
      })
    })
  }

  const askAssistant = async (promptText: string) => {
    const trimmed = promptText.trim()
    if (!trimmed || loading) return
    setError(null)
    setLoading(true)
    setMessages((prev) => [...prev, { role: 'user', text: trimmed }])

    try {
      const { snapshot, error: snapError } = await captureSnapshot()
      if (!snapshot) {
        setError(
          snapError ||
            (isBn
              ? 'এই পেজের তথ্য পড়া যায়নি। অনুগ্রহ করে সমর্থিত সরকারি পোর্টাল ট্যাবে যান।'
              : 'Could not read this page. Please switch to a supported portal tab.')
        )
        setLoading(false)
        return
      }

      const resp: any = await new Promise((resolve) => {
        chrome.runtime.sendMessage(
          {
            type: 'ASSISTANT_CHAT',
            message: trimmed,
            lang,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            serviceSlug,
            snapshot,
          } satisfies RuntimeMessage,
          (r) => resolve(r)
        )
      })

      if (resp?.status === 401) {
        onSessionExpired()
        return
      }

      if (!resp?.ok || !resp.reply) {
        setError(resp?.error || (isBn ? 'সহায়তা পাওয়া যায়নি।' : 'Could not get guidance.'))
        setLoading(false)
        return
      }

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: resp.reply, highlightRef: resp.highlightRef },
      ])

      if (voiceEnabled && hasBnVoice && isBn && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utter = new SpeechSynthesisUtterance(resp.reply)
        utter.lang = 'bn-BD'
        utter.rate = 0.95
        window.speechSynthesis.speak(utter)
      }
    } finally {
      setLoading(false)
    }
  }

  // Debounced auto-refresh when tab URL/step changes
  useEffect(() => {
    if (!autoRefresh || typeof chrome === 'undefined' || !chrome.tabs?.onUpdated) return

    const onTabChange = () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = window.setTimeout(async () => {
        const { snapshot: snap } = await captureSnapshot()
        if (!snap) return
        const stepKey = `${snap.url}::${snap.stepHeading || ''}`
        if (stepKey !== lastStepKeyRef.current) {
          lastStepKeyRef.current = stepKey
          askAssistant(isBn ? 'এই পেজে এখন কী করব?' : 'What should I do next on this page?')
        }
      }, 800)
    }

    chrome.tabs.onUpdated.addListener(onTabChange)
    chrome.tabs.onActivated?.addListener(onTabChange)
    return () => {
      if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current)
      chrome.tabs.onUpdated.removeListener(onTabChange)
      chrome.tabs.onActivated?.removeListener(onTabChange)
    }
  }, [autoRefresh, lang, serviceSlug])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim()) return
    const q = input
    setInput('')
    askAssistant(q)
  }

  return (
    <section className="guide-chat-card" data-testid="ai-guide-panel">
      <div className="guide-chat-bar">
        <span className="guide-chat-title">
          {isBn ? 'জনবন্ধু পেজ গাইড' : 'Jonobondhu Page Guide'}
        </span>
        <div className="guide-chat-controls">
          <label className="guide-auto-label">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>{isBn ? 'অটো গাইড' : 'Auto'}</span>
          </label>
          <button type="button" onClick={onToggleLang} className="guide-lang-btn">
            {isBn ? 'EN' : 'বাংলা'}
          </button>
        </div>
      </div>

      <div className="guide-quick-wrap">
        <button
          type="button"
          disabled={loading}
          onClick={() => askAssistant(isBn ? 'এই পেজে এখন কী করব?' : 'What should I do on this page now?')}
          className="btn-primary"
        >
          {loading
            ? isBn
              ? 'পেজ দেখা হচ্ছে…'
              : 'Reading page…'
            : isBn
              ? 'এই পেজে এখন কী করব?'
              : 'What should I do on this page?'}
        </button>
      </div>

      <div className="guide-chat-thread">
        {messages.length === 0 ? (
          <p className="guide-empty-hint">
            {isBn
              ? 'যেকোনো সরকারি পোর্টালে থাকাকালীন উপরের বোতামে চাপুন অথবা নিচে প্রশ্ন লিখুন — আমি এই পেজ দেখে পরবর্তী ধাপ বলে দেব।'
              : 'Click the button above or ask a question below — I will read the current page and tell you what to do next.'}
          </p>
        ) : (
          messages.map((m, idx) => (
            <div key={idx} className={m.role === 'user' ? 'guide-msg-user' : 'guide-msg-ai'}>
              <div>{m.text}</div>
              {m.highlightRef && (
                <button
                  type="button"
                  onClick={() =>
                    chrome.runtime?.sendMessage({ type: 'HIGHLIGHT_REF', ref: m.highlightRef! } satisfies RuntimeMessage)
                  }
                  className="guide-highlight-btn"
                >
                  {isBn ? 'আবার হাইলাইট করুন' : 'Highlight again'}
                </button>
              )}
            </div>
          ))
        )}
        {error && <p className="auth-error">{error}</p>}
        <div ref={threadEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="guide-composer">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isBn ? 'এই পেজ সম্পর্কে প্রশ্ন করুন…' : 'Ask about this page…'}
          className="guide-composer-input"
        />
        <button type="submit" disabled={loading || !input.trim()} className="guide-composer-send">
          {isBn ? 'পাঠান' : 'Send'}
        </button>
      </form>
    </section>
  )
}

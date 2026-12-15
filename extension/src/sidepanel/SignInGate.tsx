import React, { useState } from 'react'
import type { AuthUserSummary } from '../types/messages'
import dishariMark from './assets/dishari_mark.svg'

export interface SignInGateProps {
  apiBaseUrl: string
  webLoginUrl?: string
  onSignedIn: (payload: { token: string; expiresAt?: string; user: AuthUserSummary; apiBaseUrl?: string }) => void
}

export function SignInGate({
  apiBaseUrl,
  webLoginUrl,
  onSignedIn,
}: SignInGateProps) {
  const [useLive, setUseLive] = useState(true)
  const [liveApiUrl, setLiveApiUrl] = useState(() =>
    !apiBaseUrl.includes('localhost') && !apiBaseUrl.includes('127.0.0.1') ? apiBaseUrl : ''
  )
  const effectiveApiBaseUrl = useLive
    ? (liveApiUrl.trim().replace(/\/+$/, '') || apiBaseUrl)
    : 'http://localhost:5000/api'
  const effectiveLoginUrl =
    webLoginUrl ||
    (useLive ? 'https://dishari-website.vercel.app/login?extension=1' : 'http://localhost:3000/login?extension=1')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleOpenWebLogin = () => {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url: effectiveLoginUrl })
    } else {
      window.open(effectiveLoginUrl, '_blank', 'noopener,noreferrer')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!identifier.trim() || !password) {
      setError('ইমেইল/মোবাইল এবং পাসওয়ার্ড লিখুন।')
      return
    }
    if (useLive && effectiveApiBaseUrl.includes('localhost')) {
      setError('লাইভ মোডে সরাসরি লগইন করতে উপরের "Dishari-তে সাইন ইন করুন" বোতাম ব্যবহার করুন অথবা Live API URL দিন।')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${effectiveApiBaseUrl}/auth/login`, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          client: 'extension',
        }),
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.extensionToken || !json.user) {
        setError(json.error || 'সাইন ইন ব্যর্থ হয়েছে।')
        setLoading(false)
        return
      }
      onSignedIn({
        token: json.extensionToken,
        expiresAt: json.extensionTokenExpiresAt,
        user: json.user,
        apiBaseUrl: effectiveApiBaseUrl,
      })
    } catch {
      setError('সার্ভারের সাথে সংযোগ করা যায়নি।')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div data-testid="sign-in-gate" className="auth-gate-shell">
      <div className="auth-gate-card">
        <div className="auth-gate-brand">
          <img src={dishariMark} alt="Dishari" />
          <div>
            <h1 className="auth-gate-title">দিশারী সহকারী</h1>
            <p className="auth-gate-sub">ব্যবহার শুরু করতে সাইন ইন করুন</p>
          </div>
        </div>

        <button type="button" onClick={handleOpenWebLogin} className="btn-primary">
          Dishari-তে সাইন ইন করুন
        </button>

        <div className="auth-divider">অথবা ইমেইল ও পাসওয়ার্ড</div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {useLive && (
            <div className="auth-field">
              <label className="auth-label">Live API URL (Render)</label>
              <input
                type="url"
                value={liveApiUrl}
                onChange={(e) => setLiveApiUrl(e.target.value)}
                placeholder="https://your-backend.onrender.com/api"
                className="auth-input"
              />
            </div>
          )}
          <div className="auth-field">
            <label className="auth-label">ইমেইল বা মোবাইল নম্বর</label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com অথবা 017..."
              className="auth-input"
            />
          </div>
          <div className="auth-field">
            <label className="auth-label">পাসওয়ার্ড</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="auth-input"
            />
          </div>

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" disabled={loading} className="btn-secondary">
            {loading ? 'সাইন ইন হচ্ছে…' : 'সাইন ইন করুন'}
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--secondary)' }}>
          <span>সার্ভার: {useLive ? 'Live (Vercel)' : 'Local (localhost)'}</span>
          <button
            type="button"
            onClick={() => setUseLive((v) => !v)}
            className="guide-lang-btn"
          >
            {useLive ? 'Switch to Local' : 'Switch to Live'}
          </button>
        </div>
      </div>
    </div>
  )
}

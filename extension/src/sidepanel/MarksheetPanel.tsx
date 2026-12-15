import React, { useEffect, useState } from 'react'
import type { RuntimeMessage } from '../types/messages'

interface SubjectRow {
  code: string
  name: string
  grade: string
  gpa: number
}

interface MarksheetResult {
  studentName: string
  roll: string
  registration: string
  fatherName: string
  motherName: string
  group: string
  institutionName?: string
  gpa: number
  grade: string
  resultStatus: 'passed' | 'failed'
  subjects: SubjectRow[]
  board: string
  examYear: string
  examType: string
}

export interface MarksheetPanelProps {
  lang: 'bn' | 'en'
  onSessionExpired: () => void
}

const BOARDS = [
  'dhaka',
  'chittagong',
  'rajshahi',
  'comilla',
  'barishal',
  'sylhet',
  'dinajpur',
  'mymensingh',
  'jessore',
  'madrasah',
  'technical',
]

export function MarksheetPanel({ lang, onSessionExpired }: MarksheetPanelProps) {
  const isBn = lang === 'bn'
  const [examType, setExamType] = useState<'ssc' | 'hsc'>('hsc')
  const [examYear, setExamYear] = useState('2024')
  const [board, setBoard] = useState('dhaka')
  const [roll, setRoll] = useState('')
  const [registration, setRegistration] = useState('')
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<MarksheetResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Pre-fill from Document Locker admit card if available
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.session) return
    chrome.storage.session.get(['dishari_ext_token', 'dishari_ext_api_base'], async (res) => {
      const token = res.dishari_ext_token as string | undefined
      const apiBase = (res.dishari_ext_api_base as string | undefined) || 'https://dishari-website.onrender.com/api'
      if (!token) return
      try {
        const r = await fetch(`${apiBase}/result/locker-lookup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ examType }),
        })
        if (r.status === 401) {
          onSessionExpired()
          return
        }
        const json = await r.json().catch(() => ({}))
        if (json?.found) {
          if (json.found.roll) setRoll(String(json.found.roll))
          if (json.found.registration) setRegistration(String(json.found.registration))
          if (json.found.board) setBoard(String(json.found.board).toLowerCase())
          if (json.found.examYear) setExamYear(String(json.found.examYear))
        }
      } catch {
        // Ignore prefill network error
      }
    })
  }, [examType])

  // Listen for parsed result HTML from content script on educationboardresults.gov.bd
  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.runtime?.onMessage) return
    const listener = (msg: RuntimeMessage) => {
      if (msg.type !== 'BOARD_RESULT_DETECTED') return
      chrome.storage.session.get(['dishari_ext_token', 'dishari_ext_api_base'], async (res) => {
        const token = res.dishari_ext_token as string | undefined
        const apiBase = (res.dishari_ext_api_base as string | undefined) || 'https://dishari-website.onrender.com/api'
        if (!token) return
        try {
          const r = await fetch(`${apiBase}/result/parse-sheet`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              html: msg.html,
              roll,
              registration,
              board,
              examYear,
              examType,
            }),
          })
          if (r.status === 401) {
            onSessionExpired()
            return
          }
          const json = await r.json().catch(() => ({}))
          if (r.ok && json.result) {
            setResult(json.result)
            setStatusMsg(isBn ? 'মার্কশিট পাওয়া গেছে।' : 'Marksheet loaded.')
          }
        } catch {
          setError(isBn ? 'ফলাফল পার্স করা যায়নি।' : 'Failed to parse result.')
        }
      })
    }
    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [roll, registration, board, examYear, examType, isBn])

  const handleFillPortal = () => {
    setError(null)
    setStatusMsg(null)
    chrome.runtime.sendMessage(
      {
        type: 'FILL_BOARD_RESULT_FORM',
        fields: { examType, examYear, board, roll, registration },
      } satisfies RuntimeMessage,
      (res) => {
        if (!res?.ok) {
          setError(res?.error || (isBn ? 'পোর্টাল ট্যাব পাওয়া যায়নি।' : 'Board portal tab not ready.'))
          return
        }
        setStatusMsg(
          isBn
            ? 'তথ্য বসানো হয়েছে। এবার লাল চিহ্নিত ক্যাপচা সমাধান করে Submit চাপুন।'
            : 'Form filled. Please solve the highlighted CAPTCHA and click Submit.'
        )
      }
    )
  }

  const handleSaveToLocker = async () => {
    if (!result || saving || saved) return
    setSaving(true)
    setError(null)
    chrome.storage.session.get(['dishari_ext_token', 'dishari_ext_api_base'], async (res) => {
      const token = res.dishari_ext_token as string | undefined
      const apiBase = (res.dishari_ext_api_base as string | undefined) || 'https://dishari-website.onrender.com/api'
      if (!token) {
        onSessionExpired()
        return
      }
      try {
        const r = await fetch(`${apiBase}/result/save`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(result),
        })
        if (r.status === 401) {
          onSessionExpired()
          return
        }
        if (!r.ok) throw new Error('Save failed')
        setSaved(true)
      } catch {
        setError(isBn ? 'লকারে সংরক্ষণ ব্যর্থ হয়েছে।' : 'Failed to save to locker.')
      } finally {
        setSaving(false)
      }
    })
  }

  return (
    <section className="marksheet-card" data-testid="marksheet-panel">
      <div className="guide-chat-bar" style={{ padding: '0 0 8px 0', background: 'transparent' }}>
        <h2 className="guide-chat-title" style={{ margin: 0 }}>
          {isBn ? 'এসএসসি ও এইচএসসি মার্কশিট' : 'SSC & HSC Marksheet'}
        </h2>
      </div>

      <div className="marksheet-seg">
        <button
          type="button"
          onClick={() => setExamType('ssc')}
          className={`marksheet-seg-btn ${examType === 'ssc' ? 'active' : ''}`}
        >
          SSC
        </button>
        <button
          type="button"
          onClick={() => setExamType('hsc')}
          className={`marksheet-seg-btn ${examType === 'hsc' ? 'active' : ''}`}
        >
          HSC
        </button>
      </div>

      <div className="marksheet-grid">
        <input
          type="text"
          value={examYear}
          onChange={(e) => setExamYear(e.target.value)}
          placeholder={isBn ? 'বছর (যেমন 2024)' : 'Year'}
          className="auth-input"
        />
        <select value={board} onChange={(e) => setBoard(e.target.value)} className="auth-input">
          {BOARDS.map((b) => (
            <option key={b} value={b}>
              {b.toUpperCase()}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={roll}
          onChange={(e) => setRoll(e.target.value)}
          placeholder={isBn ? 'রোল নম্বর' : 'Roll'}
          className="auth-input"
        />
        <input
          type="text"
          value={registration}
          onChange={(e) => setRegistration(e.target.value)}
          placeholder={isBn ? 'রেজিস্ট্রেশন নম্বর' : 'Registration'}
          className="auth-input"
        />
      </div>

      <button type="button" onClick={handleFillPortal} className="btn-primary">
        {isBn ? 'পোর্টালে ফর্ম পূরণ করুন' : 'Fill Portal Form'}
      </button>

      {statusMsg && <p className="card-warn">{statusMsg}</p>}
      {error && <p className="auth-error">{error}</p>}

      {result && (
        <div className="card" style={{ padding: '10px', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '14px' }}>
            <span>{result.studentName}</span>
            <span style={{ color: 'var(--brand)' }}>GPA {result.gpa?.toFixed?.(2) ?? result.gpa} ({result.grade})</span>
          </div>
          <div className="text-secondary" style={{ fontSize: '12px' }}>
            Roll: {result.roll} · Reg: {result.registration} · {result.board} {result.examYear}
          </div>
          {Array.isArray(result.subjects) && result.subjects.length > 0 && (
            <div className="marksheet-table">
              {result.subjects.map((s, i) => (
                <div key={i} className="marksheet-row">
                  <span>{s.name || s.code}</span>
                  <strong>{s.grade}</strong>
                </div>
              ))}
            </div>
          )}
          <div className="marksheet-actions">
            <button
              type="button"
              disabled={saving || saved}
              onClick={handleSaveToLocker}
              className="btn-primary"
            >
              {saved ? (isBn ? 'সংরক্ষিত' : 'Saved') : isBn ? 'লকারে সংরক্ষণ' : 'Save to Locker'}
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary">
              {isBn ? 'প্রিন্ট' : 'Print'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

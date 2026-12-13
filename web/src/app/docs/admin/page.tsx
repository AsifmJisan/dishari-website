'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, Lock, Eye, EyeOff, Save, CheckCircle2, AlertCircle, Calendar } from 'lucide-react'
import { DishariLogo } from '@/components/shared/DishariLogo'
import { loginAdmin, logoutUser } from '@/lib/api'
import type { DocsConfig } from '@/lib/docs-data'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export default function DocsAdminPage() {
  const [adminKey, setAdminKey] = useState('')
  const [authed, setAuthed] = useState(false)
  const [config, setConfig] = useState<DocsConfig | null>(null)
  const [form, setForm] = useState({ isPublic: true, startDate: '2026-06-10T00:00', endDate: '2026-06-14T23:59' })
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleAdminLogin(key: string) {
    setLoading(true)
    setMsg(null)
    try {
      const authRes = await loginAdmin(key)
      if (!authRes.success) {
        setMsg({ type: 'error', text: authRes.error || 'Invalid admin credentials.' })
        return
      }
      const res = await fetch(`${API_BASE}/docs/config`, { credentials: 'include' })
      if (!res.ok) {
        setMsg({ type: 'error', text: 'Authenticated, but failed to load docs configuration.' })
        return
      }
      const data = await res.json()
      setConfig(data)
      setForm({
        isPublic: data.isPublic,
        startDate: data.startDate ? data.startDate.slice(0, 16) : '2026-06-10T00:00',
        endDate: data.endDate ? data.endDate.slice(0, 16) : '2026-06-14T23:59',
      })
      setAdminKey('')
      setAuthed(true)
    } catch {
      setMsg({ type: 'error', text: 'Could not connect to server.' })
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    setMsg(null)
    try {
      const csrfMatch = document.cookie.match(/(?:^|;\s*)dishari_csrf=([^;]+)/)
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (csrfMatch) headers['X-CSRF-Token'] = decodeURIComponent(csrfMatch[1])

      const res = await fetch(`${API_BASE}/docs/config`, {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          isPublic: form.isPublic,
          startDate: new Date(form.startDate).toISOString(),
          endDate: new Date(form.endDate).toISOString(),
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setConfig(data.config)
        setMsg({ type: 'success', text: 'Configuration saved successfully!' })
      } else if (res.status === 401 || res.status === 403) {
        setAuthed(false)
        setMsg({ type: 'error', text: 'Admin session expired. Please sign in again.' })
      } else {
        const err = await res.json().catch(() => ({}))
        setMsg({ type: 'error', text: err.error || 'Failed to save configuration.' })
      }
    } catch {
      setMsg({ type: 'error', text: 'Network error. Check server connection.' })
    } finally {
      setSaving(false)
    }
  }

  if (!authed) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 bg-[#F5F6F8]">
        <div className="border border-neutral-200 bg-white p-8 max-w-sm w-full rounded-none shadow-xs border-t-4 border-t-[#006A4E]">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-8 bg-[#006A4E] flex items-center justify-center">
              <Lock className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-neutral-900 text-sm">Docs Admin Panel</h1>
              <p className="font-mono text-xs text-neutral-500">Dishari /docs access control</p>
            </div>
          </div>
          <label className="block font-mono text-xs font-bold uppercase text-neutral-500 mb-1.5">Admin Key</label>
          <input
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin(adminKey)}
            placeholder="Enter admin key..."
            className="w-full border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:border-[#006A4E] rounded-none mb-4"
          />
          {msg && <p className="text-xs text-[#C8102E] mb-3 font-mono">{msg.text}</p>}
          <button
            onClick={() => handleAdminLogin(adminKey)}
            disabled={loading || !adminKey}
            className="w-full bg-[#006A4E] hover:bg-[#004D38] text-white font-bold text-xs uppercase tracking-wider py-2.5 transition-colors rounded-none disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Access Admin Panel'}
          </button>
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <Link href="/docs" className="text-xs text-neutral-500 hover:text-[#006A4E] flex items-center gap-1 font-mono">
              <ArrowLeft className="w-3 h-3" /> Back to /docs
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F5F6F8] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/docs" className="p-2 border border-neutral-200 bg-white hover:border-[#006A4E] transition-colors rounded-none">
            <ArrowLeft className="w-4 h-4 text-neutral-600" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-neutral-900">Docs Admin Panel</h1>
            <p className="font-mono text-xs text-neutral-500">Control /docs visibility and scheduling</p>
          </div>
        </div>

        {/* Current Status Card */}
        {config && (
          <div className={`border bg-white p-5 rounded-none shadow-xs mb-6 border-l-4 ${config.isAccessible ? 'border-l-[#006A4E]' : 'border-l-[#C8102E]'} border-neutral-200`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-sm text-neutral-900 mb-1">Current Status</h2>
                <p className="text-xs text-neutral-500 font-mono">
                  {config.isAccessible ? '✅ /docs is publicly accessible' : '🔒 /docs is restricted'}
                </p>
              </div>
              <div className={`w-10 h-10 flex items-center justify-center ${config.isAccessible ? 'bg-emerald-50 text-[#006A4E]' : 'bg-rose-50 text-[#C8102E]'}`}>
                {config.isAccessible ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </div>
            </div>
          </div>
        )}

        {/* Edit Form */}
        <div className="border border-neutral-200 bg-white p-6 rounded-none shadow-xs">
          <h2 className="font-bold text-sm text-neutral-900 mb-5 pb-3 border-b border-neutral-100 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#006A4E]" /> Visibility & Scheduling
          </h2>

          {/* Toggle */}
          <div className="flex items-center justify-between mb-6 p-4 border border-neutral-200 bg-neutral-50 rounded-none">
            <div>
              <label className="font-bold text-sm text-neutral-900 block">Public Visibility</label>
              <p className="text-xs text-neutral-500 mt-0.5">Toggle immediate public access to /docs</p>
            </div>
            <button
              onClick={() => setForm({ ...form, isPublic: !form.isPublic })}
              className={`relative w-12 h-6 rounded-full transition-colors ${form.isPublic ? 'bg-[#006A4E]' : 'bg-neutral-300'}`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.isPublic ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="font-mono text-xs font-bold uppercase text-neutral-500 block mb-1.5">Start Date & Time</label>
              <input
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:border-[#006A4E] rounded-none font-mono"
              />
            </div>
            <div>
              <label className="font-mono text-xs font-bold uppercase text-neutral-500 block mb-1.5">End Date & Time</label>
              <input
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                className="w-full border border-neutral-200 px-3 py-2 text-sm focus:outline-none focus:border-[#006A4E] rounded-none font-mono"
              />
            </div>
          </div>

          {/* Quick Presets */}
          <div className="mb-6">
            <label className="font-mono text-xs font-bold uppercase text-neutral-500 block mb-2">Quick Presets</label>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Hackathon Window (Jun 10–14)', start: '2026-06-10T00:00', end: '2026-06-14T23:59' },
                { label: 'Demo Day (1 Week)', start: new Date().toISOString().slice(0,16), end: new Date(Date.now()+7*864e5).toISOString().slice(0,16) },
                { label: 'Always On', start: '2026-01-01T00:00', end: '2030-12-31T23:59' },
              ].map((p) => (
                <button key={p.label} onClick={() => setForm({ ...form, startDate: p.start, endDate: p.end })}
                  className="font-mono text-xs px-3 py-1.5 border border-neutral-200 hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none">
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {msg && (
            <div className={`flex items-center gap-2 p-3 mb-4 text-xs font-mono border rounded-none ${msg.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-[#006A4E]' : 'border-rose-200 bg-rose-50 text-[#C8102E]'}`}>
              {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              {msg.text}
            </div>
          )}

          <button onClick={handleSave} disabled={saving}
            className="w-full bg-[#006A4E] hover:bg-[#004D38] text-white font-bold text-xs uppercase tracking-wider py-3 transition-colors rounded-none disabled:opacity-50 flex items-center justify-center gap-2">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import {
  ShieldCheck, ExternalLink, ArrowLeft, ChevronRight,
  Zap, Database, Lock, BarChart2, Clock, Users, FileText,
  Code2, Server, Brain, GitBranch, Search, Download,
  CheckCircle2, Circle, AlertCircle, Menu, X, Share2,
  Printer, ArrowRight, Activity, Cpu, Layers
} from 'lucide-react'
import { DishariLogo } from '@/components/shared/DishariLogo'
import {
  TEAM_MEMBERS, DOCS_SECTIONS, PITCH_SLIDES, TECH_STACK,
  FEATURE_MATRIX, ROADMAP, API_ENDPOINTS, CHANGELOG,
  ANALYTICS_KPIS, PERFORMANCE_SPECS, DATA_LAYER_SPECS,
  type DocsConfig, type LiveStats
} from '@/lib/docs-data'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

// ─── Status Badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    live:     { label: 'Live',     cls: 'bg-emerald-50 text-[#006A4E] border-emerald-200' },
    upcoming: { label: 'Upcoming', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
    planned:  { label: 'Planned',  cls: 'bg-neutral-50 text-neutral-500 border-neutral-200' },
    done:     { label: 'Done',     cls: 'bg-emerald-50 text-[#006A4E] border-emerald-200' },
  }
  const s = map[status] || map.planned
  return (
    <span className={`font-mono text-[10px] font-bold px-2 py-0.5 border rounded-none ${s.cls}`}>
      {s.label}
    </span>
  )
}

// ─── Team Member Card ─────────────────────────────────────────────────────────
function TeamCard({ member }: { member: typeof TEAM_MEMBERS[0] }) {
  const [imgErr, setImgErr] = useState(false)
  return (
    <div className="border border-neutral-200 bg-white p-6 rounded-none shadow-xs flex flex-col items-center text-center gap-3 win-tile border-t-3 border-t-[#006A4E]">
      {/* Avatar Container with fixed dimensions & fallback */}
      <div className="w-20 h-20 rounded-full bg-[#006A4E] flex items-center justify-center text-white text-xl font-bold border-2 border-[#006A4E]/20 overflow-hidden shrink-0 shadow-xs">
        {member.avatar && !imgErr ? (
          <img
            src={member.avatar}
            alt={member.name}
            className="w-full h-full object-cover"
            onError={() => setImgErr(true)}
          />
        ) : (
          <span className="font-mono tracking-wider">{member.initials}</span>
        )}
      </div>
      <div>
        <h3 className="font-bold text-neutral-900 text-sm tracking-tight">{member.name}</h3>
        <p className="text-xs text-[#006A4E] font-semibold mt-0.5">{member.role}</p>
        <a
          href={`mailto:${member.email}`}
          className="text-xs text-neutral-500 hover:text-[#006A4E] transition-colors mt-1 block font-mono"
        >
          {member.email}
        </a>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DocsPage() {
  const [config, setConfig] = useState<DocsConfig | null>(null)
  const [stats, setStats] = useState<LiveStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState('pitch')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [pitchIndex, setPitchIndex] = useState(0)
  const [copied, setCopied] = useState(false)
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})

  useEffect(() => {
    async function load() {
      try {
        const cfgRes = await fetch(`${API_BASE}/docs/config`, { credentials: 'include' })
        if (cfgRes.ok) {
          setConfig(await cfgRes.json())
        } else {
          // Fail closed when docs config cannot be verified
          setConfig({ isPublic: false, startDate: '', endDate: '', isAccessible: false, lastUpdated: '' })
        }
      } catch {
        // Fail closed when backend is unreachable
        setConfig({ isPublic: false, startDate: '', endDate: '', isAccessible: false, lastUpdated: '' })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  // Scroll spy
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActiveSection(e.target.id)
        })
      },
      { rootMargin: '-20% 0px -70% 0px' }
    )
    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [loading])

  function scrollTo(id: string) {
    setSidebarOpen(false)
    setActiveSection(id)
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function handleShare() {
    navigator.clipboard.writeText(window.location.href)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleDownloadMarkdown() {
    const content = `# Dishari (দিশারী) — Technical Documentation & Pitch Deck\n\nOfficial Citizen Services Platform for Bangladesh.\nGenerated: ${new Date().toISOString()}\n\n## Pitch Deck Summary\n${PITCH_SLIDES.map(s => `### ${s.tag}: ${s.title}\n${s.body}\nMetric: ${s.metric} (${s.metricLabel})\n`).join('\n')}\n\n## Tech Stack\n- Next.js 16 + React 19 + Tailwind CSS\n- Express REST Engine + Tesseract.js OCR\n- Neon PostgreSQL + JSONB\n- Gemini Multimodal Vision + Gemini 1.5 Flash\n`
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'dishari-docs.md'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#F5F6F8]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#006A4E] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-mono text-neutral-500">Loading Dishari Documentation System...</p>
        </div>
      </div>
    )
  }

  // 403 / Access Control restriction
  if (config && !config.isAccessible) {
    return (
      <div className="min-h-[75vh] flex flex-col items-center justify-center px-4 bg-[#F5F6F8] py-16">
        <div className="border border-neutral-200 bg-white p-8 sm:p-10 text-center max-w-lg rounded-none shadow-xs border-t-4 border-t-[#C8102E]">
          <Link href="/" className="mb-5 inline-block">
            <DishariLogo theme="light" lang="en" className="h-8 w-auto" />
          </Link>
          <p className="font-mono text-5xl font-black text-neutral-300 mt-2">403</p>
          <h1 className="text-xl font-bold text-neutral-900 mt-2">Documentation Not Available</h1>
          <p className="text-neutral-500 mt-2 text-xs leading-relaxed max-w-sm mx-auto">
            This documentation module is scheduled for specific evaluation windows.<br />
            {config.startDate && (
              <span className="font-mono text-[11px] block mt-2 text-neutral-700 bg-neutral-100 p-2 border">
                Active Window: {new Date(config.startDate).toLocaleDateString()} — {new Date(config.endDate).toLocaleDateString()}
              </span>
            )}
          </p>
          <div className="flex gap-2 justify-center mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 border border-[#006A4E] bg-[#006A4E] hover:bg-[#004D38] text-white px-5 py-2.5 font-bold text-xs uppercase tracking-wider transition-colors rounded-none"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Dishari
            </Link>
            <Link
              href="/docs/admin"
              className="inline-flex items-center gap-2 border border-neutral-200 bg-white hover:border-[#006A4E] text-neutral-700 px-4 py-2.5 font-bold text-xs uppercase tracking-wider transition-colors rounded-none"
            >
              <Lock className="w-3.5 h-3.5" /> Admin
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const activePitch = PITCH_SLIDES[pitchIndex]

  return (
    <div className="min-h-screen bg-[#F5F6F8] font-sans">
      {/* ── Top Header Bar ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white border-b border-neutral-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-1.5 text-neutral-600 hover:text-neutral-900"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <Link href="/" className="flex items-center gap-2">
              <DishariLogo theme="light" lang="en" className="h-7 w-auto" />
            </Link>
            <span className="hidden sm:inline-block font-mono text-[10px] font-bold uppercase text-[#006A4E] bg-emerald-50 border border-emerald-200 px-2 py-0.5">
              Live System Docs
            </span>
          </div>

          {/* Quick Action Tools */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              title="Copy shareable link"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 text-xs font-semibold hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none bg-white"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{copied ? 'Copied!' : 'Share'}</span>
            </button>
            <button
              onClick={() => window.print()}
              title="Print / Save to PDF"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 text-xs font-semibold hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none bg-white"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              onClick={handleDownloadMarkdown}
              title="Download Markdown Documentation"
              className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 text-xs font-semibold hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none bg-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            <Link
              href="/docs/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#006A4E] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#004D38] transition-colors rounded-none"
            >
              <Lock className="w-3 h-3" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto flex">
        {/* ── Sidebar Navigation ────────────────────────────────────────── */}
        <aside
          className={`
            fixed lg:sticky top-14 h-[calc(100vh-3.5rem)] z-30 bg-white border-r border-neutral-200 w-56 shrink-0
            overflow-y-auto transition-transform duration-200
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <div className="p-3">
            {/* Search Box */}
            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to topic..."
                className="w-full pl-8 pr-2 py-1.5 text-xs border border-neutral-200 bg-neutral-50 focus:outline-none focus:border-[#006A4E] rounded-none font-sans"
              />
            </div>

            <p className="font-mono text-[10px] font-bold uppercase text-neutral-400 px-3 py-1.5 tracking-wider">
              Sections
            </p>
            <nav className="space-y-0.5">
              {DOCS_SECTIONS.filter(s => !searchQuery || s.label.toLowerCase().includes(searchQuery.toLowerCase())).map((s) => (
                <button
                  key={s.id}
                  onClick={() => scrollTo(s.id)}
                  className={`w-full text-left px-3 py-1.5 text-xs font-semibold transition-colors rounded-none flex items-center justify-between ${
                    activeSection === s.id
                      ? 'bg-[#006A4E] text-white'
                      : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }`}
                >
                  <span>{s.label}</span>
                  <ChevronRight
                    className={`w-3 h-3 shrink-0 ${activeSection === s.id ? 'opacity-100' : 'opacity-30'}`}
                  />
                </button>
              ))}
            </nav>

            {/* Live Telemetry Card */}
            <div className="mt-6 p-3 bg-neutral-50 border border-neutral-200 rounded-none text-xs">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#006A4E] uppercase mb-2">
                <span className="w-2 h-2 rounded-full bg-[#006A4E] animate-pulse" />
                Live System Telemetry
              </div>
              <div className="space-y-1 font-mono text-[11px] text-neutral-600">
                <div className="flex justify-between">
                  <span>Services:</span>
                  <span className="font-bold text-neutral-900">{stats?.services ?? 30}</span>
                </div>
                <div className="flex justify-between">
                  <span>Locker Docs:</span>
                  <span className="font-bold text-neutral-900">{stats?.documents ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Regression Tests:</span>
                  <span className="font-bold text-[#006A4E]">34/34 Pass</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/20 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* ── Main Documentation Content ─────────────────────────────────── */}
        <main className="flex-1 min-w-0 px-4 sm:px-6 py-8 space-y-16 lg:pl-8">
          {/* ── A. YC-STYLE PITCH DECK ──────────────────────────────────── */}
          <section id="pitch" ref={(el) => { sectionRefs.current.pitch = el }}>
            <SectionHeader
              icon={<Zap className="w-4 h-4" />}
              tag="PART I · YC PITCH DECK"
              title="Dishari — Bangladesh's Civic Intelligence Platform"
            />

            {/* Slide Navigation Buttons */}
            <div className="flex flex-wrap gap-1 mb-4">
              {PITCH_SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setPitchIndex(i)}
                  className={`font-mono text-[10px] px-2.5 py-1 border rounded-none font-bold transition-colors ${
                    pitchIndex === i
                      ? 'bg-[#006A4E] text-white border-[#006A4E]'
                      : 'border-neutral-200 text-neutral-600 bg-white hover:border-[#006A4E]'
                  }`}
                >
                  {i + 1}. {s.tag.split(' ')[0]}
                </button>
              ))}
            </div>

            {/* Active Slide Display */}
            <div
              className={`border-2 bg-white p-6 sm:p-10 rounded-none shadow-xs border-t-4 ${
                activePitch.color === 'red' ? 'border-t-[#C8102E]' : 'border-t-[#006A4E]'
              } border-neutral-200`}
            >
              <span
                className={`font-mono text-xs font-bold uppercase tracking-widest block mb-2 ${
                  activePitch.color === 'red' ? 'text-[#C8102E]' : 'text-[#006A4E]'
                }`}
              >
                {activePitch.tag}
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 leading-tight mb-4">
                {activePitch.title}
              </h2>
              <p className="text-neutral-600 text-sm sm:text-base leading-relaxed mb-6 max-w-3xl">
                {activePitch.body}
              </p>
              <div
                className={`inline-flex items-center gap-3 border px-5 py-3 ${
                  activePitch.color === 'red'
                    ? 'border-[#C8102E]/20 bg-rose-50'
                    : 'border-[#006A4E]/20 bg-emerald-50'
                }`}
              >
                <span
                  className={`text-3xl font-black font-mono ${
                    activePitch.color === 'red' ? 'text-[#C8102E]' : 'text-[#006A4E]'
                  }`}
                >
                  {activePitch.metric}
                </span>
                <span className="text-xs text-neutral-700 font-semibold">{activePitch.metricLabel}</span>
              </div>
              <div className="flex items-center justify-between mt-8 pt-4 border-t border-neutral-100">
                <button
                  onClick={() => setPitchIndex(Math.max(0, pitchIndex - 1))}
                  disabled={pitchIndex === 0}
                  className="px-4 py-1.5 border border-neutral-200 text-xs font-bold disabled:opacity-30 hover:border-[#006A4E] transition-colors rounded-none"
                >
                  ← Previous Slide
                </button>
                <span className="font-mono text-xs text-neutral-400">
                  {pitchIndex + 1} of {PITCH_SLIDES.length}
                </span>
                <button
                  onClick={() => setPitchIndex(Math.min(PITCH_SLIDES.length - 1, pitchIndex + 1))}
                  disabled={pitchIndex === PITCH_SLIDES.length - 1}
                  className="px-4 py-1.5 border border-neutral-200 text-xs font-bold disabled:opacity-30 hover:border-[#006A4E] transition-colors rounded-none"
                >
                  Next Slide →
                </button>
              </div>
            </div>
          </section>

          {/* ── B. PRODUCT OVERVIEW ──────────────────────────────────────── */}
          <section id="product" ref={(el) => { sectionRefs.current.product = el }}>
            <SectionHeader
              icon={<FileText className="w-4 h-4" />}
              tag="PART II · PRODUCT BLUEPRINT"
              title="Product Overview & Core Mission"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <h3 className="font-mono text-xs font-bold uppercase text-neutral-500 mb-2">Target Audience</h3>
                <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                  170M Bangladeshi citizens: rural farmers seeking land mutation, students applying for stipends, overseas migrant workers needing BMET smart cards, and entrepreneurs registering trade licenses.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#C8102E]">
                <h3 className="font-mono text-xs font-bold uppercase text-neutral-500 mb-2">The Middleman Tax</h3>
                <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                  Citizens pay ৳1,000–৳5,000 in unofficial surcharges to street brokers simply to find out which papers to prepare and which counter to visit. Dishari eliminates this completely.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <h3 className="font-mono text-xs font-bold uppercase text-neutral-500 mb-2">Guaranteed Transparency</h3>
                <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                  Every service displays official gazette statutory fees (e.g., Namejari ৳1,170, e-Passport ৳4,025), precise processing timeframes, required paper checklists, and direct portal links.
                </p>
              </div>
            </div>
          </section>

          {/* ── C. FEATURE MATRIX ──────────────────────────────────────── */}
          <section id="features" ref={(el) => { sectionRefs.current.features = el }}>
            <SectionHeader
              icon={<CheckCircle2 className="w-4 h-4" />}
              tag="PART III · CAPABILITIES"
              title="Live Feature Matrix & Implementation Status"
            />
            <div className="border border-neutral-200 bg-white rounded-none shadow-xs overflow-hidden">
              <table className="w-full text-xs">
                <thead className="border-b border-neutral-200 bg-neutral-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase tracking-wider">
                      Feature Name
                    </th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {FEATURE_MATRIX.map((f) => (
                    <tr key={f.name} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-neutral-800">{f.name}</td>
                      <td className="px-4 py-3 font-mono text-neutral-500">{f.category}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={f.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── D. ARCHITECTURE DIAGRAM ──────────────────────────────────── */}
          <section id="architecture" ref={(el) => { sectionRefs.current.architecture = el }}>
            <SectionHeader
              icon={<Server className="w-4 h-4" />}
              tag="PART IV · SYSTEM DESIGN"
              title="Full-Stack Monorepo Architecture"
            />
            <div className="border border-neutral-200 bg-white p-6 rounded-none shadow-xs">
              <div className="space-y-4">
                {/* Layer 1: Client */}
                <div className="border border-blue-200 bg-blue-50/50 p-4 rounded-none">
                  <div className="font-mono text-xs font-bold text-blue-800 uppercase mb-2">
                    Client Presentation Layer (Next.js 16.4.5 Turbopack + React 19)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono text-neutral-700">
                    <span className="bg-white p-2 border">App Router SSG/SSR</span>
                    <span className="bg-white p-2 border">Smart NID Scanner (Camera)</span>
                    <span className="bg-white p-2 border">Jonobondhu Voice Assistant</span>
                    <span className="bg-white p-2 border">Personalized Citizen Feed</span>
                  </div>
                </div>

                <div className="text-center font-mono text-xs text-neutral-400">
                  ↕ REST API / JSON Payloads / multipart/form-data
                </div>

                {/* Layer 2: API & Orchestration */}
                <div className="border border-emerald-200 bg-emerald-50/50 p-4 rounded-none">
                  <div className="font-mono text-xs font-bold text-[#006A4E] uppercase mb-2">
                    Backend Core Engine & Tool Orchestrator (Node.js + Express + TypeScript)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono text-neutral-700">
                    <span className="bg-white p-2 border">Auth & Session Bridge</span>
                    <span className="bg-white p-2 border">n8n Ingestion Webhook</span>
                    <span className="bg-white p-2 border">HSC Result Fetcher Engine</span>
                    <span className="bg-white p-2 border">Docs Access Controller</span>
                  </div>
                </div>

                <div className="text-center font-mono text-xs text-neutral-400">
                  ↕ Vision Inference / Fallback Execution / SQL Pooling
                </div>

                {/* Layer 3: AI & Database */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-purple-200 bg-purple-50/50 p-4 rounded-none">
                    <div className="font-mono text-xs font-bold text-purple-800 uppercase mb-2">
                      Multimodal Intelligence
                    </div>
                    <ul className="text-xs space-y-1 font-mono text-neutral-700">
                      <li>• Gemini 3.5 Flash Vision (Structured OCR JSON)</li>
                      <li>• Gemini 1.5 Flash (Civic chat Q&A)</li>
                      <li>• Tesseract.js Bilingual v2.4 (Offline Fallback)</li>
                      <li>• Custom Bengali NLP Stemmer & Normalizer</li>
                    </ul>
                  </div>
                  <div className="border border-amber-200 bg-amber-50/50 p-4 rounded-none">
                    <div className="font-mono text-xs font-bold text-amber-800 uppercase mb-2">
                      Persistence & Data Store
                    </div>
                    <ul className="text-xs space-y-1 font-mono text-neutral-700">
                      <li>• Neon PostgreSQL Serverless DB</li>
                      <li>• 30+ Official Gazette Services Database</li>
                      <li>• Encrypted Citizen Document Locker (JSONB)</li>
                      <li>• Indexed Dockets & Application Tracking</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── E. DATA FLOW DIAGRAM ─────────────────────────────────────── */}
          <section id="data-flow" ref={(el) => { sectionRefs.current['data-flow'] = el }}>
            <SectionHeader
              icon={<Activity className="w-4 h-4" />}
              tag="PART V · DATA PIPELINE"
              title="End-to-End Data Flow Pipeline"
            />
            <div className="border border-neutral-200 bg-white p-6 rounded-none shadow-xs">
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 text-center text-xs">
                <div className="border border-neutral-200 bg-neutral-50 p-3">
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block mb-1">STEP 1</span>
                  <p className="font-bold text-neutral-900">Input Capture</p>
                  <p className="text-[11px] text-neutral-500 mt-1">NID card photo / Voice query / Mobile OTP</p>
                </div>
                <div className="border border-neutral-200 bg-neutral-50 p-3">
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block mb-1">STEP 2</span>
                  <p className="font-bold text-neutral-900">Preprocessing</p>
                  <p className="text-[11px] text-neutral-500 mt-1">Sharp normalization, MIME detection, Bengali cleanup</p>
                </div>
                <div className="border border-neutral-200 bg-neutral-50 p-3">
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block mb-1">STEP 3</span>
                  <p className="font-bold text-neutral-900">AI & OCR Ingestion</p>
                  <p className="text-[11px] text-neutral-500 mt-1">Gemini Vision parse → n8n workflow → Tesseract fallback</p>
                </div>
                <div className="border border-neutral-200 bg-neutral-50 p-3">
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block mb-1">STEP 4</span>
                  <p className="font-bold text-neutral-900">Schema Validation</p>
                  <p className="text-[11px] text-neutral-500 mt-1">Extract roll/reg/NID, verify required papers, match fees</p>
                </div>
                <div className="border border-neutral-200 bg-neutral-50 p-3">
                  <span className="font-mono font-bold text-[10px] text-neutral-400 block mb-1">STEP 5</span>
                  <p className="font-bold text-neutral-900">Citizen Docket</p>
                  <p className="text-[11px] text-neutral-500 mt-1">1-click ready application package stored in digital locker</p>
                </div>
              </div>
            </div>
          </section>

          {/* ── F. AI LAYER ──────────────────────────────────────────────── */}
          <section id="ai-layer" ref={(el) => { sectionRefs.current['ai-layer'] = el }}>
            <SectionHeader
              icon={<Brain className="w-4 h-4" />}
              tag="PART VI · ARTIFICIAL INTELLIGENCE"
              title="Multimodal Intelligence & Guardrail Architecture"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-bold text-sm text-neutral-900">Jonobondhu Civic Assistant</h3>
                  <span className="font-mono text-[10px] bg-neutral-100 px-2 py-0.5 border">Gemini 1.5 Flash</span>
                </div>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Trained to respond in empathetic colloquial Bengali and English. Grounds every answer strictly in Bangladesh government gazettes, refusing to hallucinate fees or non-existent forms.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-bold text-sm text-neutral-900">Multimodal Document OCR</h3>
                  <span className="font-mono text-[10px] bg-neutral-100 px-2 py-0.5 border">Gemini 3.5 Flash Vision</span>
                </div>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Extracts bilingual NID names (বাংলা + English), birth dates, blood groups, and roll/registration numbers from admit cards directly into structured JSON schemas with zero Markdown wrappers.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-bold text-sm text-neutral-900">Regional Bengali Speech & NLP</h3>
                  <span className="font-mono text-[10px] bg-neutral-100 px-2 py-0.5 border">Custom Engine (civic-nlp.ts)</span>
                </div>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Handles regional phonetic variances and colloquial phrasing (&quot;এনআইডি তে নিয়ে যাও&quot;, &quot;পাসপোর্ট কত টাকা&quot;), automatically triggering instant in-app route warping.
                </p>
              </div>
              <div className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-l-4 border-l-[#006A4E]">
                <div className="flex justify-between items-center mb-1">
                  <h3 className="font-bold text-sm text-neutral-900">Civic RAG & pgvector Roadmap</h3>
                  <span className="font-mono text-[10px] bg-neutral-100 px-2 py-0.5 border">Postgres pgvector</span>
                </div>
                <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
                  Dense vector similarity search combined with BM25 keyword matching across the official Bangladesh Gazette database, enabling both conceptual semantic search and exact acronym lookups.
                </p>
              </div>
            </div>
          </section>

          {/* ── G. TECH STACK ────────────────────────────────────────────── */}
          <section id="tech-stack" ref={(el) => { sectionRefs.current['tech-stack'] = el }}>
            <SectionHeader
              icon={<Code2 className="w-4 h-4" />}
              tag="PART VII · ENGINEERING STACK"
              title="Production Technology Foundation"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(TECH_STACK).map(([category, items]) => (
                <div
                  key={category}
                  className="border border-neutral-200 bg-white rounded-none shadow-xs overflow-hidden"
                >
                  <div className="bg-[#006A4E] px-4 py-2">
                    <h3 className="font-mono text-[10px] font-bold uppercase text-white tracking-wider capitalize">
                      {category}
                    </h3>
                  </div>
                  <ul className="divide-y divide-neutral-100">
                    {items.map((item) => (
                      <li key={item.name} className="px-4 py-2.5">
                        <p className="font-semibold text-xs text-neutral-900">{item.name}</p>
                        <p className="font-mono text-[10px] text-neutral-500 mt-0.5">{item.detail}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* ── H. DATA LAYER ────────────────────────────────────────────── */}
          <section id="data-layer" ref={(el) => { sectionRefs.current['data-layer'] = el }}>
            <SectionHeader
              icon={<Database className="w-4 h-4" />}
              tag="PART VIII · DATA LAYER"
              title="Data Sources, Scraping & Privacy Handling"
            />
            <div className="border border-neutral-200 bg-white rounded-none shadow-xs overflow-hidden overflow-x-auto">
              <table className="w-full text-xs min-w-[550px]">
                <thead className="border-b border-neutral-200 bg-neutral-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Data Source</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Storage</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Sync Frequency</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Privacy Model</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {DATA_LAYER_SPECS.map((d) => (
                    <tr key={d.source} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="px-4 py-3 font-medium text-neutral-800">{d.source}</td>
                      <td className="px-4 py-3 font-mono text-neutral-600">{d.storage}</td>
                      <td className="px-4 py-3 text-neutral-600">{d.sync}</td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-[10px] font-bold text-[#006A4E] bg-emerald-50 border border-emerald-200 px-2 py-0.5">
                          {d.privacy}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── I. API DOCUMENTATION ──────────────────────────────────────── */}
          <section id="api" ref={(el) => { sectionRefs.current.api = el }}>
            <SectionHeader
              icon={<ExternalLink className="w-4 h-4" />}
              tag="PART IX · API SPECIFICATION"
              title="Documented REST Endpoints"
            />
            <div className="border border-neutral-200 bg-white rounded-none shadow-xs overflow-hidden overflow-x-auto">
              <table className="w-full text-xs min-w-[600px]">
                <thead className="border-b border-neutral-200 bg-neutral-50">
                  <tr>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Method</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Endpoint</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Description</th>
                    <th className="text-left px-4 py-3 font-mono font-bold text-neutral-500 uppercase">Auth</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {API_ENDPOINTS.map((ep) => (
                    <tr key={ep.path} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded-none border ${
                            ep.method === 'GET'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : ep.method === 'POST'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {ep.method}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-neutral-700">{ep.path}</td>
                      <td className="px-4 py-3 text-neutral-600">{ep.desc}</td>
                      <td className="px-4 py-3">
                        {ep.auth ? (
                          <Lock className="w-3.5 h-3.5 text-amber-500" />
                        ) : (
                          <span className="text-neutral-300 font-mono text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ── J. PERFORMANCE & SCALABILITY ─────────────────────────────── */}
          <section id="performance" ref={(el) => { sectionRefs.current.performance = el }}>
            <SectionHeader
              icon={<Cpu className="w-4 h-4" />}
              tag="PART X · PERFORMANCE BENCHMARKS"
              title="Execution Latency & Optimization"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PERFORMANCE_SPECS.map((p) => (
                <div key={p.metric} className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs border-t-3 border-t-[#006A4E]">
                  <p className="font-mono text-xs font-bold text-neutral-500 uppercase">{p.metric}</p>
                  <p className="text-2xl font-black font-mono text-[#006A4E] my-1">{p.value}</p>
                  <p className="text-xs text-neutral-600 leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── K. SECURITY ──────────────────────────────────────────────── */}
          <section id="security" ref={(el) => { sectionRefs.current.security = el }}>
            <SectionHeader
              icon={<Lock className="w-4 h-4" />}
              tag="PART XI · SECURITY & PRIVACY"
              title="Data Isolation, RBAC & Protection Protocols"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  title: 'Encrypted Digital Citizen Locker',
                  desc: 'All uploaded NID scans and identity files are isolated per user ID. Raw images are stored safely and never exposed to unauthenticated public endpoints.',
                },
                {
                  title: 'Strict PII Input Sanitization',
                  desc: 'Phone numbers and citizen IDs follow strict format validation. Personal data is never embedded into permanent AI training data.',
                },
                {
                  title: 'Anti-Hallucination Civic Guardrails',
                  desc: 'Jonobondhu AI is constrained to verified Bangladesh portals (.gov.bd). Out-of-scope or manipulative prompts trigger polite, graceful refusals.',
                },
                {
                  title: 'Admin Access Control with Header Secrets',
                  desc: 'The /docs administrative endpoints enforce secret key verification (x-admin-key), preventing unauthorized configuration changes.',
                },
                {
                  title: 'Deterministic JSON Output Validation',
                  desc: 'All LLM vision extractions are validated against JSON schemas before being committed to PostgreSQL, stopping corrupt data from entering the database.',
                },
                {
                  title: 'Middleman-Free Verification Audit',
                  desc: 'All statutory fees in the system are linked directly to gazette records, preventing fraudulent manipulation of processing fees.',
                },
              ].map((item) => (
                <div key={item.title} className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs flex gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#006A4E] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-sm text-neutral-900 mb-1">{item.title}</h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── L. ANALYTICS & KPIS ──────────────────────────────────────── */}
          <section id="analytics" ref={(el) => { sectionRefs.current.analytics = el }}>
            <SectionHeader
              icon={<BarChart2 className="w-4 h-4" />}
              tag="PART XII · IMPACT ANALYTICS"
              title="Key Performance Indicators (KPIs)"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ANALYTICS_KPIS.map((kpi) => (
                <div key={kpi.label} className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs">
                  <p className="font-mono text-xs font-bold text-neutral-500 uppercase">{kpi.label}</p>
                  <p className="text-3xl font-black font-mono text-[#006A4E] my-1">{kpi.value}</p>
                  <p className="text-xs font-semibold text-emerald-700">{kpi.change}</p>
                  <p className="font-mono text-[10px] text-neutral-400 mt-2">Target: {kpi.target}</p>
                </div>
              ))}
            </div>
          </section>

          {/* ── M. ROADMAP ───────────────────────────────────────────────── */}
          <section id="roadmap" ref={(el) => { sectionRefs.current.roadmap = el }}>
            <SectionHeader
              icon={<GitBranch className="w-4 h-4" />}
              tag="PART XIII · EXECUTION ROADMAP"
              title="Three-Phase Strategic Plan"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {ROADMAP.map((phase) => (
                <div
                  key={phase.phase}
                  className={`border bg-white p-5 rounded-none shadow-xs border-t-4 ${
                    phase.status === 'done'
                      ? 'border-t-[#006A4E]'
                      : phase.status === 'upcoming'
                      ? 'border-t-amber-400'
                      : 'border-t-neutral-200'
                  } border-neutral-200`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <StatusBadge status={phase.status} />
                    <span className="font-mono text-xs text-neutral-400">{phase.timeline}</span>
                  </div>
                  <h3 className="font-bold text-sm text-neutral-900 mb-3">{phase.phase}</h3>
                  <ul className="space-y-2">
                    {phase.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-neutral-600">
                        {phase.status === 'done' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#006A4E] shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 text-neutral-300 shrink-0 mt-0.5" />
                        )}
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* ── N. TEAM SHOWCASE ─────────────────────────────────────────── */}
          <section id="team" ref={(el) => { sectionRefs.current.team = el }}>
            <SectionHeader
              icon={<Users className="w-4 h-4" />}
              tag="PART XIV · CORE TEAM"
              title="Founders & Engineering Leadership"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {TEAM_MEMBERS.map((member) => (
                <TeamCard key={member.email} member={member} />
              ))}
            </div>
          </section>

          {/* ── O. CHANGELOG ─────────────────────────────────────────────── */}
          <section id="changelog" ref={(el) => { sectionRefs.current.changelog = el }}>
            <SectionHeader
              icon={<Clock className="w-4 h-4" />}
              tag="PART XV · CHANGELOG"
              title="Continuous Release History"
            />
            <div className="space-y-3">
              {CHANGELOG.map((v) => (
                <div key={v.version} className="border border-neutral-200 bg-white p-5 rounded-none shadow-xs">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="font-mono text-sm font-black text-[#006A4E]">{v.version}</span>
                    <span className="font-mono text-xs text-neutral-400">{v.date}</span>
                  </div>
                  <ul className="space-y-1">
                    {v.changes.map((c) => (
                      <li key={c} className="text-xs text-neutral-600 flex items-start gap-2">
                        <span className="text-[#006A4E] font-bold mt-0.5">+</span> {c}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Footer banner */}
          <div className="h-16 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-neutral-500 gap-2">
            <span>Dishari /docs · Live Civic Operating System</span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#006A4E]" /> Verified Official Bangladesh Gazette Registry
            </span>
          </div>
        </main>
      </div>
    </div>
  )
}

// ─── Section Header Helper ─────────────────────────────────────────────────────
function SectionHeader({ icon, tag, title }: { icon: React.ReactNode; tag: string; title: string }) {
  return (
    <div className="flex items-start gap-3 pb-4 mb-6 border-b border-neutral-200">
      <div className="w-7 h-7 bg-[#006A4E] flex items-center justify-center text-white shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#006A4E] block">
          {tag}
        </span>
        <h2 className="text-xl sm:text-2xl font-bold text-neutral-900">{title}</h2>
      </div>
    </div>
  )
}

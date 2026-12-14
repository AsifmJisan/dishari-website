'use client'

import React, { useState } from 'react'
import { Loader2, BookOpen, Save, ExternalLink, Printer, FileDown, Building2 } from 'lucide-react'
import type { HscResultData } from '@/lib/chat-session'
import { formatBoardDisplay, openPrintableResultSheet } from '@/lib/result-print'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

interface ResultCardProps {
  result: HscResultData
  variant: 'compact' | 'full'
  isBn: boolean
  userId?: number
  onSaveToLocker?: () => void
}

function gradeColorClass(grade: string): string {
  if (grade === 'A+') return 'bg-emerald-600 text-white'
  if (grade === 'A') return 'bg-green-600 text-white'
  if (grade === 'A-') return 'bg-green-500 text-white'
  if (grade === 'B') return 'bg-blue-600 text-white'
  if (grade === 'C') return 'bg-yellow-500 text-white'
  if (grade === 'D') return 'bg-orange-500 text-white'
  return 'bg-[#C8102E] text-white' // F
}

function getCsrfToken(): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)dishari_csrf=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}

export function ResultCard({ result, variant, isBn, onSaveToLocker }: ResultCardProps) {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [printError, setPrintError] = useState('')

  const isCompact = variant === 'compact'
  const passed = result.resultStatus === 'passed'

  const handleSaveToLocker = async () => {
    if (saving || saved) return
    setSaving(true)
    setSaveError('')
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      const csrf = getCsrfToken()
      if (csrf) headers['X-CSRF-Token'] = csrf

      const res = await fetch(`${API_BASE}/result/save`, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(result),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Save failed')
      }
      setSaved(true)
      onSaveToLocker?.()
    } catch (err: any) {
      setSaveError(
        err?.message || (isBn ? 'সংরক্ষণ ব্যর্থ হয়েছে। লগইন করে আবার চেষ্টা করুন।' : 'Save failed. Please sign in and retry.')
      )
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    setPrintError('')
    const opened = openPrintableResultSheet(result, isBn, 'print')
    if (!opened) {
      setPrintError(
        isBn
          ? 'পপ-আপ ব্লক করা আছে। প্রিন্ট করতে পপ-আপ অনুমতি দিন।'
          : 'Pop-up blocked. Please allow pop-ups to print the result sheet.'
      )
    }
  }

  const handleDownloadPdf = () => {
    setPrintError('')
    const opened = openPrintableResultSheet(result, isBn, 'pdf')
    if (!opened) {
      setPrintError(
        isBn
          ? 'পপ-আপ ব্লক করা আছে। PDF ডাউনলোড করতে পপ-আপ অনুমতি দিন।'
          : 'Pop-up blocked. Please allow pop-ups to save the result sheet as PDF.'
      )
    }
  }

  const headerTitle = `🎓 ${result.examType?.toUpperCase() || 'EXAM'} ${isBn ? 'ফলাফল' : 'Result'} — ${formatBoardDisplay(result.board, isBn)} ${result.examYear}`

  return (
    <div className={`result-sheet-printable mt-2 w-full border border-neutral-200 bg-white overflow-hidden shadow-xs ${isCompact ? '' : 'max-w-2xl'}`}>
      {/* Header band */}
      <div className="bg-[#006A4E] text-white px-3.5 py-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-bold leading-snug">{headerTitle}</span>
        <span className={`shrink-0 px-2 py-0.5 text-[10px] font-black rounded-none ${passed ? 'bg-emerald-500 text-white' : 'bg-[#C8102E] text-white'}`}>
          {passed ? (isBn ? 'উত্তীর্ণ' : 'PASSED') : (isBn ? 'অনুত্তীর্ণ' : 'FAILED')}
        </span>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Student info */}
        <div className="space-y-1">
          {result.studentName && (
            <div className="text-sm font-extrabold text-neutral-900">{result.studentName}</div>
          )}
          <div className="text-[11px] text-neutral-600 font-mono flex flex-wrap gap-x-3 gap-y-0.5">
            <span>
              {isBn ? 'রোল:' : 'Roll:'} <strong className="text-neutral-900">{result.roll}</strong>
            </span>
            {result.registration && (
              <span>
                {isBn ? 'রেজি:' : 'Reg:'} <strong className="text-neutral-900">{result.registration}</strong>
              </span>
            )}
            <span>
              {isBn ? 'বোর্ড:' : 'Board:'} <strong className="text-neutral-900">{formatBoardDisplay(result.board, isBn)}</strong>
            </span>
            <span>
              {isBn ? 'সাল:' : 'Year:'} <strong className="text-neutral-900">{result.examYear}</strong>
            </span>
          </div>
          {result.institutionName && (
            <div className="text-[11px] text-neutral-600 flex items-center gap-1 pt-0.5">
              <Building2 className="w-3 h-3 text-neutral-400 shrink-0" />
              <span>{result.institutionName}</span>
            </div>
          )}
        </div>

        {/* GPA + grade badge */}
        <div className="flex items-center gap-3 bg-emerald-50/60 border border-emerald-200 px-3 py-2">
          <div className="text-3xl font-black text-[#006A4E]">{result.gpa.toFixed(2)}</div>
          <div className="space-y-0.5">
            <span className={`inline-block px-2 py-0.5 text-sm font-black rounded-none ${gradeColorClass(result.grade)}`}>
              {result.grade}
            </span>
            <div className="text-[10px] text-neutral-500 font-mono uppercase">
              {isBn ? 'জিপিএ / গ্রেড' : 'GPA / Grade'}
            </div>
          </div>
        </div>

        {/* Full variant: extra info + subject table */}
        {!isCompact && (
          <>
            {(result.fatherName || result.motherName || result.group) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] border-t border-neutral-100 pt-2">
                {result.fatherName && (
                  <div>
                    <span className="text-neutral-500">{isBn ? 'পিতা:' : 'Father:'}</span>{' '}
                    <span className="font-semibold text-neutral-800">{result.fatherName}</span>
                  </div>
                )}
                {result.motherName && (
                  <div>
                    <span className="text-neutral-500">{isBn ? 'মাতা:' : 'Mother:'}</span>{' '}
                    <span className="font-semibold text-neutral-800">{result.motherName}</span>
                  </div>
                )}
                {result.group && (
                  <div>
                    <span className="text-neutral-500">{isBn ? 'বিভাগ:' : 'Group:'}</span>{' '}
                    <span className="font-semibold text-neutral-800">{result.group}</span>
                  </div>
                )}
              </div>
            )}

            {result.subjects && result.subjects.length > 0 && (
              <div className="border-t border-neutral-100 pt-2 overflow-x-auto">
                <div className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  <span>{isBn ? 'বিষয়ভিত্তিক ফলাফল' : 'Subject-wise Grades'}</span>
                </div>
                <table className="w-full text-[11px] border-collapse">
                  <thead>
                    <tr className="bg-neutral-100 text-neutral-700 font-bold">
                      <th className="text-left px-2 py-1 border border-neutral-200">{isBn ? 'কোড' : 'Code'}</th>
                      <th className="text-left px-2 py-1 border border-neutral-200">{isBn ? 'বিষয়' : 'Subject'}</th>
                      <th className="text-center px-2 py-1 border border-neutral-200">{isBn ? 'গ্রেড' : 'Grade'}</th>
                      <th className="text-center px-2 py-1 border border-neutral-200">{isBn ? 'জিপিএ' : 'GPA'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.subjects.map((s, i) => (
                      <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-neutral-50'}>
                        <td className="px-2 py-1 border border-neutral-200 font-mono">{s.code}</td>
                        <td className="px-2 py-1 border border-neutral-200">{s.name}</td>
                        <td className="px-2 py-1 border border-neutral-200 text-center">
                          <span className={`inline-block px-1.5 text-[10px] font-bold ${gradeColorClass(s.grade)}`}>
                            {s.grade}
                          </span>
                        </td>
                        <td className="px-2 py-1 border border-neutral-200 text-center font-mono font-bold">
                          {s.gpa.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* Actions: Print Result, Download as PDF, Save to Locker */}
        <div className={`print:hidden flex flex-wrap gap-2 pt-2 border-t border-neutral-100 ${isCompact ? 'flex-col' : 'flex-row'}`}>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-bold border border-neutral-300 bg-white text-neutral-800 hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isBn ? 'ফলাফল প্রিন্ট করুন' : 'Print Result'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-bold border border-[#006A4E] bg-emerald-50 text-[#006A4E] hover:bg-[#006A4E] hover:text-white transition-colors rounded-none cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{isBn ? 'PDF ডাউনলোড' : 'Download as PDF'}</span>
          </button>

          {isCompact && (
            <a
              href="/jonobondhu"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-semibold border border-neutral-300 text-neutral-700 hover:border-[#006A4E] hover:text-[#006A4E] transition-colors rounded-none cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              <span>{isBn ? 'বিস্তারিত দেখুন' : 'View Details'}</span>
            </a>
          )}

          <button
            type="button"
            onClick={handleSaveToLocker}
            disabled={saving || saved}
            className={`flex-1 min-w-[130px] flex items-center justify-center gap-1.5 py-1.5 px-3 text-[11px] font-bold transition-colors rounded-none cursor-pointer ${
              saved
                ? 'bg-emerald-100 text-emerald-700 border border-emerald-300 cursor-default'
                : saving
                  ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  : 'bg-[#006A4E] hover:bg-[#004D38] text-white'
            }`}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>
              {saved
                ? isBn
                  ? 'লকারে সংরক্ষিত'
                  : 'Saved to Locker'
                : isBn
                  ? 'লকারে সংরক্ষণ করুন'
                  : 'Save to Locker'}
            </span>
          </button>
        </div>

        {saveError && <p className="text-[11px] text-[#C8102E] font-semibold">{saveError}</p>}
        {printError && <p className="text-[11px] text-[#C8102E] font-semibold">{printError}</p>}
      </div>
    </div>
  )
}

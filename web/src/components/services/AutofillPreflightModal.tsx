'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Loader2,
  Play,
  Puzzle,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import type { FillPlan, Service } from '@/types'
import { createFillSession, fetchFillPlan, type UserProfile } from '@/lib/api'
import { sendStartFillToExtension, useDishariExtension } from '@/lib/extension-bridge'

interface AutofillPreflightModalProps {
  service: Service
  user: UserProfile
  lang: 'bn' | 'en'
  onClose: () => void
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

export default function AutofillPreflightModal({
  service,
  user,
  lang,
  onClose,
}: AutofillPreflightModalProps) {
  const isBn = lang === 'bn'
  const { connected } = useDishariExtension()
  const [plan, setPlan] = useState<FillPlan | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [confirmedSuggested, setConfirmedSuggested] = useState<Record<string, boolean>>({})
  const [starting, setStarting] = useState(false)
  const [startedTaskId, setStartedTaskId] = useState<string | null>(null)

  const loadPlan = useCallback(
    async (nextOverrides?: Record<string, string>) => {
      setLoading(true)
      setError(null)
      try {
        const data = await fetchFillPlan(service.slug, user.id || 1, nextOverrides)
        setPlan(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load fill plan')
      } finally {
        setLoading(false)
      }
    },
    [service.slug, user.id]
  )

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  const handleApplyOverrides = async () => {
    await loadPlan(overrides)
  }

  const handleStartAutofill = async () => {
    if (!plan) return
    setStarting(true)
    setError(null)
    try {
      const mergedValues = { ...plan.values, ...overrides }
      const session = await createFillSession({
        userId: user.id || 1,
        serviceSlug: service.slug,
        serviceNameBn: service.name_bn,
        serviceNameEn: service.name_en,
        officialPortalUrl: service.official_url,
        planSnapshot: { coverage: plan.coverage },
      })

      if (typeof window !== 'undefined') {
        localStorage.setItem('dishari_last_fill_task_id', session.taskId)
      }

      const ack = await sendStartFillToExtension({
        serviceSlug: service.slug,
        taskId: session.taskId,
        fillToken: session.fillToken,
        apiBaseUrl: API_BASE,
        plan: {
          values: mergedValues,
          files: plan.files.map((f) => ({
            key: f.key,
            url: f.signedUrl,
            fileName: f.fileName,
            mimeType: f.mimeType,
          })),
        },
      })

      if (!ack.ok) {
        setError(ack.error || (isBn ? 'এক্সটেনশনের সাথে সংযোগ করা যায়নি' : 'Could not reach extension'))
        return
      }

      setStartedTaskId(session.taskId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start autofill')
    } finally {
      setStarting(false)
    }
  }

  const unconfirmedCount =
    plan?.suggested.filter((s) => !confirmedSuggested[s.field]).length ?? 0

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-neutral-900 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Header */}
        <div className="bg-[#006A4E] text-white px-5 py-4 flex items-center justify-between border-b-2 border-[#004D38]">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider opacity-85">
              {isBn ? 'প্রি-ফ্লাইট চেকলিস্ট • অটো-ফিল' : 'PRE-FLIGHT CHECKLIST • AUTOFILL'}
            </div>
            <h3 className="text-lg font-bold">
              {isBn ? service.name_bn : service.name_en}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-white/15 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Extension Handshake Status */}
          <div
            className={`p-3 border flex items-start gap-3 ${
              connected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <Puzzle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              {connected ? (
                <>
                  <div className="font-bold">
                    {isBn ? 'Dishari Autofill এক্সটেনশন সংযুক্ত আছে' : 'Dishari Autofill extension is connected'}
                  </div>
                  <div>
                    {isBn
                      ? 'ক্যাপচা, ওটিপি, ফি পেমেন্ট ও চূড়ান্ত জমা আপনি নিজে সম্পন্ন করবেন।'
                      : 'You will complete CAPTCHA, OTP, payment, and the final submit click.'}
                  </div>
                </>
              ) : (
                <>
                  <div className="font-bold">
                    {isBn ? 'Dishari Autofill এক্সটেনশন পাওয়া যায়নি' : 'Dishari Autofill extension not detected'}
                  </div>
                  <div>
                    {isBn
                      ? 'Chrome-এ chrome://extensions খুলে Developer mode চালু করুন এবং extension/dist ফোল্ডার Load unpacked করুন।'
                      : 'Open chrome://extensions, enable Developer mode, and Load unpacked extension/dist.'}
                  </div>
                </>
              )}
            </div>
          </div>

          {loading ? (
            <div className="py-10 flex flex-col items-center gap-2 text-neutral-600 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-[#006A4E]" />
              <span>{isBn ? 'আপনার ডকুমেন্ট লকার যাচাই করা হচ্ছে…' : 'Checking your Document Locker…'}</span>
            </div>
          ) : error ? (
            <div className="p-3 border border-red-300 bg-red-50 text-red-900 text-xs">{error}</div>
          ) : startedTaskId ? (
            <div className="p-5 border border-emerald-300 bg-emerald-50 space-y-3">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>
                  {isBn ? 'অটো-ফিল শুরু হয়েছে! সরকারি ট্যাব দেখুন।' : 'Autofill started! Check the portal tab.'}
                </span>
              </div>
              <p className="text-xs text-emerald-800">
                {isBn
                  ? `টাস্ক আইডি: ${startedTaskId}। ড্যাশবোর্ডে লাইভ অগ্রগতি ও ট্র্যাকিং নম্বর সংরক্ষিত হবে।`
                  : `Task ID: ${startedTaskId}. Live progress and tracking number will appear on your dashboard.`}
              </p>
              <div className="flex gap-2">
                <Link
                  href="/dashboard"
                  className="px-4 py-2 bg-[#006A4E] text-white text-xs font-bold uppercase"
                >
                  {isBn ? 'ড্যাশবোর্ডে দেখুন' : 'View on Dashboard'}
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </button>
              </div>
            </div>
          ) : plan ? (
            <>
              {/* Coverage Summary */}
              <div className="flex items-center justify-between border border-neutral-200 bg-neutral-50 px-4 py-3">
                <span className="text-sm font-bold text-neutral-900">
                  {isBn
                    ? `প্রস্তুতি: ${plan.coverage.filled}/${plan.coverage.total}টি তথ্য প্রস্তুত`
                    : `Readiness: ${plan.coverage.filled}/${plan.coverage.total} fields ready`}
                </span>
                <span className="text-xs font-mono text-[#006A4E] font-bold">
                  {Math.round((plan.coverage.filled / Math.max(1, plan.coverage.total)) * 100)}%
                </span>
              </div>

              {/* Green: Ready */}
              <div className="border border-emerald-200 bg-emerald-50/60 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>{isBn ? 'প্রস্তুত তথ্য ও কাগজপত্র (সবুজ)' : 'Ready from Locker & Profile (Green)'}</span>
                </div>
                <div className="text-xs text-emerald-800">
                  {isBn
                    ? `${Object.keys(plan.values).length}টি তথ্য ও ${plan.files.length}টি সংযুক্ত নথি পাওয়া গেছে।`
                    : `${Object.keys(plan.values).length} field values and ${plan.files.length} attached file(s) ready.`}
                </div>
              </div>

              {/* Amber: AI Suggested Transliterations */}
              {plan.suggested.length > 0 && (
                <div className="border border-amber-300 bg-amber-50/70 p-3 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                    <Sparkles className="w-4 h-4 text-amber-700" />
                    <span>
                      {isBn
                        ? 'AI প্রস্তাবিত ইংরেজি বানান — অনুগ্রহ করে নিশ্চিত করুন (হলুদ)'
                        : 'AI-Suggested English Transliteration — Please Confirm (Amber)'}
                    </span>
                  </div>
                  {plan.suggested.map((item) => (
                    <div key={item.field} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-white p-2 border border-amber-200">
                      <span className="text-xs font-semibold text-neutral-800 sm:w-44">
                        {isBn ? item.labelBn : item.labelEn}
                      </span>
                      <input
                        type="text"
                        value={overrides[item.field] ?? item.value}
                        onChange={(e) =>
                          setOverrides((prev) => ({ ...prev, [item.field]: e.target.value }))
                        }
                        className="flex-1 border border-neutral-300 px-2 py-1 text-xs"
                      />
                      <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(confirmedSuggested[item.field])}
                          onChange={(e) =>
                            setConfirmedSuggested((prev) => ({
                              ...prev,
                              [item.field]: e.target.checked,
                            }))
                          }
                        />
                        <span>{isBn ? 'নিশ্চিত' : 'Confirm'}</span>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Red: Missing */}
              {plan.missing.length > 0 && (
                <div className="border border-red-200 bg-red-50/70 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                      <XCircle className="w-4 h-4 text-red-700" />
                      <span>
                        {isBn
                          ? `অনুপস্থিত তথ্য (${plan.missing.length}টি) — আগেই পূরণ করুন (লাল)`
                          : `Missing Information (${plan.missing.length}) — Fill Before Opening Portal (Red)`}
                      </span>
                    </div>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-red-900 underline"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      <span>{isBn ? 'লকারে আপলোড করুন' : 'Upload to Locker'}</span>
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {plan.missing
                      .filter((m) => !m.field.startsWith('documents.'))
                      .map((m) => (
                        <div key={m.field} className="bg-white border border-red-200 p-2 space-y-1">
                          <label className="block text-[11px] font-bold text-neutral-800">
                            {isBn ? m.labelBn : m.labelEn}
                          </label>
                          <input
                            type={m.field.includes('dob') ? 'date' : 'text'}
                            placeholder={m.hint}
                            value={overrides[m.field] ?? ''}
                            onChange={(e) =>
                              setOverrides((prev) => ({ ...prev, [m.field]: e.target.value }))
                            }
                            className="w-full border border-neutral-300 px-2 py-1 text-xs"
                          />
                        </div>
                      ))}
                  </div>

                  {Object.keys(overrides).length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyOverrides}
                      className="px-3 py-1.5 bg-neutral-900 text-white text-xs font-bold cursor-pointer"
                    >
                      {isBn ? 'তথ্য সংরক্ষণ ও পুনরায় যাচাই' : 'Save & Re-check'}
                    </button>
                  )}
                </div>
              )}

              {unconfirmedCount > 0 && (
                <div className="flex items-center gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {isBn
                      ? 'শুরু করার আগে হলুদ চিহ্নিত প্রস্তাবিত নামগুলো নিশ্চিত করুন।'
                      : 'Please confirm the amber suggested spellings before starting.'}
                  </span>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={!connected || starting || unconfirmedCount > 0}
                  onClick={handleStartAutofill}
                  className="px-5 py-2.5 bg-[#006A4E] hover:bg-[#004D38] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                >
                  {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                  <span>{isBn ? 'সরকারি পোর্টালে অটো-ফিল শুরু করুন' : 'Start Autofill on Portal'}</span>
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

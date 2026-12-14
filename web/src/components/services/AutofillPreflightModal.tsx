'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileUp,
  Loader2,
  Play,
  Puzzle,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import type { CitizenDocument, FillPlan, Service } from '@/types'
import { createApplication, createFillSession, fetchFillPlan, type UserProfile } from '@/lib/api'
import { sendStartFillToExtension, useDishariExtension } from '@/lib/extension-bridge'
import { getEmbedPortalConfig, isEmbedPortalEnabled } from '@/lib/embed-portal'

interface AutofillPreflightModalProps {
  service: Service
  user: UserProfile
  userDocs?: CitizenDocument[]
  lang: 'bn' | 'en'
  onClose: () => void
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

const NID_CORRECTION_ITEMS: Array<{
  key: string
  labelBn: string
  labelEn: string
  fields: Array<{ currentKey: string; newKey: string; labelBn: string; labelEn: string; type?: 'text' | 'date' }>
  docIndex: number
}> = [
  {
    key: 'name',
    labelBn: 'নাম (বাংলা / ইংরেজি)',
    labelEn: 'Name (Bangla / English)',
    fields: [
      { currentKey: 'current.nameBn', newKey: 'new.nameBn', labelBn: 'নাম (বাংলা)', labelEn: 'Name (Bangla)' },
      { currentKey: 'current.nameEn', newKey: 'new.nameEn', labelBn: 'নাম (ইংরেজি)', labelEn: 'Name (English)' },
    ],
    docIndex: 0,
  },
  {
    key: 'father_name',
    labelBn: 'পিতার নাম',
    labelEn: "Father's Name",
    fields: [{ currentKey: 'current.fatherName', newKey: 'new.fatherName', labelBn: 'পিতার নাম', labelEn: "Father's Name" }],
    docIndex: 2,
  },
  {
    key: 'mother_name',
    labelBn: 'মাতার নাম',
    labelEn: "Mother's Name",
    fields: [{ currentKey: 'current.motherName', newKey: 'new.motherName', labelBn: 'মাতার নাম', labelEn: "Mother's Name" }],
    docIndex: 2,
  },
  {
    key: 'dob',
    labelBn: 'জন্ম তারিখ',
    labelEn: 'Date of Birth',
    fields: [{ currentKey: 'current.dob', newKey: 'new.dob', labelBn: 'জন্ম তারিখ', labelEn: 'Date of Birth', type: 'date' }],
    docIndex: 1,
  },
  {
    key: 'blood_group',
    labelBn: 'রক্তের গ্রুপ',
    labelEn: 'Blood Group',
    fields: [{ currentKey: 'current.bloodGroup', newKey: 'new.bloodGroup', labelBn: 'রক্তের গ্রুপ', labelEn: 'Blood Group' }],
    docIndex: 0,
  },
  {
    key: 'address',
    labelBn: 'ঠিকানা',
    labelEn: 'Address',
    fields: [{ currentKey: 'current.address', newKey: 'new.address', labelBn: 'ঠিকানা', labelEn: 'Address' }],
    docIndex: 4,
  },
]

export default function AutofillPreflightModal({
  service,
  user,
  userDocs = [],
  lang,
  onClose,
}: AutofillPreflightModalProps) {
  const isBn = lang === 'bn'
  const { connected } = useDishariExtension()
  const automationMode = service.automation ?? 'guide'
  const embedPolicy = service.embedPolicy ?? service.embed_policy ?? 'embed_ok'
  const canEmbed = embedPolicy === 'embed_ok' && isEmbedPortalEnabled() && Boolean(getEmbedPortalConfig(service.slug))

  const [plan, setPlan] = useState<FillPlan | null>(null)
  const [loading, setLoading] = useState(automationMode !== 'guide')
  const [error, setError] = useState<string | null>(null)
  const [extensionRejection, setExtensionRejection] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, string>>({})
  const [selectedItems, setSelectedItems] = useState<string[]>(['name'])
  const [confirmedSuggested, setConfirmedSuggested] = useState<Record<string, boolean>>({})
  const [starting, setStarting] = useState(false)
  const [startedTaskId, setStartedTaskId] = useState<string | null>(null)
  const [docketSavedId, setDocketSavedId] = useState<string | null>(null)
  const [savingDocket, setSavingDocket] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const loadPlan = useCallback(
    async (nextOverrides?: Record<string, string>, nextSelected?: string[]) => {
      if (automationMode === 'guide') {
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)
      try {
        const sel = service.slug === 'nid-correction' ? (nextSelected ?? selectedItems) : undefined
        const data = await fetchFillPlan(service.slug, user.id || 1, nextOverrides, sel)
        setPlan(data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load fill plan')
      } finally {
        setLoading(false)
      }
    },
    [automationMode, selectedItems, service.slug, user.id]
  )

  useEffect(() => {
    loadPlan()
  }, [loadPlan])

  const handleApplyOverrides = async () => {
    await loadPlan(overrides)
  }

  const handleCopyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
    } catch {
      // Ignore clipboard errors in restricted environments
    }
  }

  const handleSaveAssistDocket = async () => {
    setSavingDocket(true)
    setError(null)
    try {
      const mergedValues = { ...(plan?.values ?? {}), ...overrides }
      const res = await createApplication({
        userId: user.id || 1,
        serviceSlug: service.slug,
        serviceNameBn: service.name_bn,
        serviceNameEn: service.name_en,
        applicantData: {
          fullName: user.full_name,
          phone: user.phone,
          email: user.email,
          ...mergedValues,
        },
        documentsAttached: userDocs.map((d) => d.file_name),
        officialPortalUrl: service.official_url,
      })
      if (res.success && res.application) {
        setDocketSavedId(res.application.docket_id)
      }
    } catch {
      setError(isBn ? 'আবেদন ডকেট সংরক্ষণে সমস্যা হয়েছে' : 'Failed to save application docket')
    } finally {
      setSavingDocket(false)
    }
  }

  const handleStartAutofill = async () => {
    if (!plan) return
    setStarting(true)
    setError(null)
    setExtensionRejection(null)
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
        mode: 'tab',
        plan: {
          values: mergedValues,
          selected: service.slug === 'nid-correction' ? selectedItems : plan.selected,
          files: plan.files.map((f) => ({
            key: f.key,
            url: f.signedUrl,
            fileName: f.fileName,
            mimeType: f.mimeType,
          })),
        },
      })

      if (!ack.ok) {
        setExtensionRejection(
          ack.error ||
            (isBn
              ? 'এক্সটেনশন এই সেবার ফর্মটি অটো-ফিল করতে পারেনি। নিচের কপি ডকেট ব্যবহার করুন।'
              : 'Extension could not autofill this service. Use the assist docket below.')
        )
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
          {/* Extension Handshake Status (shown for full/assist modes) */}
          {automationMode !== 'guide' && (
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
                        ? 'আমি ফর্ম পূরণ করে দেব। লগইন, ওটিপি, ফেস ভেরিফিকেশন আর ফি আপনি নিজে করবেন।'
                        : "I'll fill the form. You'll handle login, OTP, face verification, and payment."}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="font-bold">
                      {isBn ? 'এক্সটেনশন ইনস্টল করুন' : 'Install Dishari Autofill Extension'}
                    </div>
                    <div>
                      {isBn
                        ? 'Chrome-এ chrome://extensions খুলে Developer mode চালু করুন এবং extension/dist ফোল্ডার Load unpacked করুন। নিচের কপি ডকেট দিয়েও আবেদন করতে পারেন।'
                        : 'Open chrome://extensions, enable Developer mode, and Load unpacked extension/dist. You can also use the Copy Docket below.'}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {extensionRejection && (
            <div className="p-3 border border-red-300 bg-red-50 text-red-900 text-xs space-y-1">
              <div className="font-bold">
                {isBn ? 'এক্সটেনশন এই সেবাটি অটো-ফিল করতে পারেনি' : 'Extension rejected this service'}
              </div>
              <div>{extensionRejection}</div>
            </div>
          )}

          {automationMode === 'guide' ? (
            <div className="space-y-4">
              <div className="p-3 border border-neutral-200 bg-neutral-50 text-xs text-neutral-800">
                {isBn
                  ? 'এই সেবার জন্য ধাপে ধাপে গাইড ও প্রয়োজনীয় কাগজপত্রের চেকলিস্ট নিচে দেওয়া হলো।'
                  : 'Step-by-step guide and required document checklist for this service:'}
              </div>

              {service.required_docs && service.required_docs.length > 0 && (
                <div className="border border-neutral-200 p-3 space-y-2">
                  <div className="text-xs font-bold text-neutral-900">
                    {isBn ? 'প্রয়োজনীয় কাগজপত্র' : 'Required Documents'}
                  </div>
                  <ul className="space-y-1.5 text-xs text-neutral-700 list-disc pl-4">
                    {service.required_docs.map((doc, idx) => (
                      <li key={idx}>
                        <span className="font-semibold">{isBn ? doc.name_bn : doc.name_en}</span>
                        {doc.note_bn && isBn ? ` — ${doc.note_bn}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {service.steps && service.steps.length > 0 && (
                <div className="border border-neutral-200 p-3 space-y-2">
                  <div className="text-xs font-bold text-neutral-900">
                    {isBn ? 'আবেদনের ধাপসমূহ' : 'Application Steps'}
                  </div>
                  <ol className="space-y-1.5 text-xs text-neutral-700 list-decimal pl-4">
                    {service.steps.map((st) => (
                      <li key={st.step}>
                        <span className="font-semibold">{st.title_bn}</span>: {st.description_bn}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {docketSavedId && (
                <div className="p-3 border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs flex items-center justify-between gap-2">
                  <span>
                    {isBn ? `ডকেট সংরক্ষিত হয়েছে: ${docketSavedId}` : `Docket saved: ${docketSavedId}`}
                  </span>
                  <Link href="/dashboard" className="font-bold underline">
                    {isBn ? 'ড্যাশবোর্ড দেখুন' : 'View Dashboard'}
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'বন্ধ করুন' : 'Close'}
                </button>
                <button
                  type="button"
                  disabled={savingDocket}
                  onClick={handleSaveAssistDocket}
                  className="px-4 py-2 border border-[#006A4E] bg-white text-[#006A4E] text-xs font-bold cursor-pointer"
                >
                  {savingDocket
                    ? isBn
                      ? 'সংরক্ষণ হচ্ছে…'
                      : 'Saving…'
                    : isBn
                    ? 'ড্যাশবোর্ডে সংরক্ষণ করুন'
                    : 'Save to Dashboard'}
                </button>
                {service.official_url && service.official_url !== '#' && (
                  <a
                    href={service.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 bg-[#006A4E] hover:bg-[#004D38] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
                  >
                    <span>{isBn ? 'পোর্টাল খুলুন' : 'Open Portal'}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          ) : loading ? (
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
              {/* NID Correction Step 1: Select items to correct */}
              {service.slug === 'nid-correction' && (
                <div className="border border-neutral-300 bg-white p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-neutral-200 pb-2">
                    <span className="text-xs font-bold text-neutral-900">
                      {isBn ? 'ধাপ ১: কী সংশোধন করতে চান?' : 'Step 1: What do you want to correct?'}
                    </span>
                    <span className="text-[11px] font-mono text-neutral-600">
                      {service.lastVerified || service.last_verified
                        ? isBn
                          ? `যাচাই: ${service.lastVerified || service.last_verified}`
                          : `Verified: ${service.lastVerified || service.last_verified}`
                        : isBn
                        ? 'সর্বশেষ যাচাই: TODO (টিম যাচাই বাকি)'
                        : 'Last verified: TODO'}
                    </span>
                  </div>

                  {!(service.lastVerified || service.last_verified) && (
                    <div className="p-2 border border-amber-300 bg-amber-50 text-amber-950 text-[11px]">
                      {isBn
                        ? 'টিম নোট (TODO): লাইভ পোর্টালের সাথে সর্বশেষ যাচাইয়ের তারিখ এখনও যুক্ত হয়নি।'
                        : 'Team TODO: Catalog verification date for nid-correction is not set yet.'}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {NID_CORRECTION_ITEMS.map((item) => {
                      const checked = selectedItems.includes(item.key)
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center gap-2 p-2 border text-xs font-semibold cursor-pointer ${
                            checked
                              ? 'border-[#006A4E] bg-emerald-50 text-[#004D38]'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...selectedItems, item.key]
                                : selectedItems.filter((k) => k !== item.key)
                              const safeNext = next.length > 0 ? next : [item.key]
                              setSelectedItems(safeNext)
                              loadPlan(overrides, safeNext)
                            }}
                          />
                          <span>{isBn ? item.labelBn : item.labelEn}</span>
                        </label>
                      )
                    })}
                  </div>

                  {/* Per-ticked-item Current, New, and Required Supporting Doc */}
                  <div className="space-y-2.5 pt-1">
                    {NID_CORRECTION_ITEMS.filter((item) => selectedItems.includes(item.key)).map((item) => {
                      const catalogDoc = service.required_docs?.[item.docIndex] || service.required_docs?.[0]
                      return (
                        <div key={item.key} className="border border-neutral-200 bg-neutral-50 p-2.5 space-y-2">
                          <div className="text-xs font-bold text-neutral-900">
                            {isBn ? item.labelBn : item.labelEn}
                          </div>
                          {item.fields.map((f) => (
                            <div key={f.newKey} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-semibold text-neutral-600 mb-0.5">
                                  {isBn ? `বর্তমান ${f.labelBn}` : `Current ${f.labelEn}`}
                                </label>
                                <input
                                  type={f.type || 'text'}
                                  value={overrides[f.currentKey] ?? plan.values[f.currentKey] ?? ''}
                                  onChange={(e) =>
                                    setOverrides((prev) => ({ ...prev, [f.currentKey]: e.target.value }))
                                  }
                                  className="w-full border border-neutral-300 bg-white px-2 py-1 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold text-[#006A4E] mb-0.5">
                                  {isBn ? `সঠিক (নতুন) ${f.labelBn}` : `New Correct ${f.labelEn}`}
                                </label>
                                <input
                                  type={f.type || 'text'}
                                  value={overrides[f.newKey] ?? plan.values[f.newKey] ?? ''}
                                  onChange={(e) =>
                                    setOverrides((prev) => ({ ...prev, [f.newKey]: e.target.value }))
                                  }
                                  placeholder={isBn ? 'সঠিক তথ্য লিখুন' : 'Enter correct value'}
                                  className="w-full border border-[#006A4E] bg-white px-2 py-1 text-xs"
                                />
                              </div>
                            </div>
                          ))}
                          {catalogDoc && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-700 pt-1 border-t border-neutral-200">
                              <span>
                                {isBn ? 'প্রয়োজনীয় দলিল: ' : 'Required doc: '}
                                <strong>{isBn ? catalogDoc.name_bn : catalogDoc.name_en}</strong>
                              </span>
                              <Link
                                href="/dashboard?tab=locker"
                                className="inline-flex items-center gap-1 font-bold text-[#006A4E] underline"
                              >
                                <FileUp className="w-3 h-3" />
                                <span>{isBn ? 'লকার থেকে নিন / আপলোড করুন' : 'Pick from Locker / Upload'}</span>
                              </Link>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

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

              {/* Assist Docket (shown when extension is missing, rejected, or in assist mode) */}
              {(!connected || Boolean(extensionRejection) || automationMode === 'assist') && (
                <div className="border border-neutral-300 bg-neutral-50 p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-900">
                      {isBn
                        ? 'সহায়ক কপি ডকেট (পোর্টালে কপি-পেস্ট করুন)'
                        : 'Assist Copy Docket (Copy values into portal)'}
                    </span>
                    <button
                      type="button"
                      disabled={savingDocket}
                      onClick={handleSaveAssistDocket}
                      className="px-2.5 py-1 border border-[#006A4E] bg-white text-[#006A4E] text-[11px] font-bold cursor-pointer"
                    >
                      {savingDocket
                        ? isBn
                          ? 'সংরক্ষণ হচ্ছে…'
                          : 'Saving…'
                        : docketSavedId
                        ? isBn
                          ? `সংরক্ষিত (${docketSavedId})`
                          : `Saved (${docketSavedId})`
                        : isBn
                        ? 'ড্যাশবোর্ডে সংরক্ষণ করুন'
                        : 'Save to Dashboard'}
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {Object.entries({ ...plan.values, ...overrides }).map(([k, v]) => (
                      <div
                        key={k}
                        className="flex items-center justify-between gap-2 bg-white border border-neutral-200 px-2.5 py-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-neutral-500 block">{k}</span>
                          <span className="font-semibold text-neutral-900 break-all">{v}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyValue(k, v)}
                          className="shrink-0 px-2.5 py-1 border border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKey === k ? (
                            <>
                              <Check className="w-3 h-3 text-[#006A4E]" />
                              <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{isBn ? 'কপি করুন' : 'Copy'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                    {Object.keys({ ...plan.values, ...overrides }).length === 0 && (
                      <div className="text-xs text-neutral-500">
                        {isBn ? 'এখনও কোনো মান প্রস্তুত নেই।' : 'No values prepared yet.'}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-neutral-300 bg-white text-neutral-800 text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                {service.official_url && service.official_url !== '#' && (
                  <a
                    href={service.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-900 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                  >
                    <span>{isBn ? 'পোর্টাল খুলুন' : 'Open Portal'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {canEmbed && (
                  <Link
                    href={`/services/${service.slug}/apply`}
                    onClick={() => {
                      if (typeof window !== 'undefined') {
                        sessionStorage.setItem('dishari_preflight_overrides', JSON.stringify(overrides))
                      }
                    }}
                    className="px-5 py-2.5 bg-[#006A4E] hover:bg-[#004D38] text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>{isBn ? 'এখানেই ফর্ম খুলুন' : 'Open Form Here'}</span>
                  </Link>
                )}
                <button
                  type="button"
                  disabled={!connected || starting || unconfirmedCount > 0}
                  onClick={handleStartAutofill}
                  className={
                    canEmbed
                      ? 'px-4 py-2.5 border border-[#006A4E] bg-white text-[#006A4E] hover:bg-[#F0FAF5] disabled:opacity-50 text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer'
                      : 'px-5 py-2.5 bg-[#006A4E] hover:bg-[#004D38] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer'
                  }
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

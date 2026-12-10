'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Loader2, Save, Sparkles, UserCheck } from 'lucide-react'
import { fetchLockerProfile, updateLockerProfile } from '@/lib/api'

interface LockerProfileCardProps {
  userId: number
  lang: 'bn' | 'en'
  refreshKey?: number
}

interface FieldSpec {
  key: string
  bn: string
  en: string
  placeholder: string
  type?: 'text' | 'date'
}

const PROFILE_GROUPS: Array<{ titleBn: string; titleEn: string; fields: FieldSpec[] }> = [
  {
    titleBn: 'ব্যক্তিগত ও পরিচয় তথ্য',
    titleEn: 'Personal & Identity',
    fields: [
      { key: 'full_name_bn', bn: 'পূর্ণ নাম (বাংলা)', en: 'Full Name (Bangla)', placeholder: 'যেমন: আয়ান আহমেদ' },
      { key: 'full_name_en', bn: 'পূর্ণ নাম (ইংরেজি)', en: 'Full Name (English)', placeholder: 'e.g. Ayan Ahmed' },
      { key: 'dob', bn: 'জন্ম তারিখ', en: 'Date of Birth', placeholder: 'YYYY-MM-DD', type: 'date' },
      { key: 'gender', bn: 'লিঙ্গ', en: 'Gender', placeholder: 'পুরুষ / নারী' },
      { key: 'nid_number', bn: 'এনআইডি নম্বর', en: 'NID Number', placeholder: '১০ বা ১৭ ডিজিট' },
      { key: 'br_number', bn: 'জন্ম নিবন্ধন নম্বর', en: 'Birth Reg Number', placeholder: '১৭ ডিজিট' },
      { key: 'blood_group', bn: 'রক্তের গ্রুপ', en: 'Blood Group', placeholder: 'O+, A+, B+...' },
      { key: 'tin_number', bn: 'ই-টিআইএন নম্বর', en: 'e-TIN Number', placeholder: '১২ ডিজিট' },
    ],
  },
  {
    titleBn: 'পিতা ও মাতার তথ্য',
    titleEn: 'Parents Information',
    fields: [
      { key: 'father_name_bn', bn: 'পিতার নাম (বাংলা)', en: "Father's Name (Bangla)", placeholder: 'বাংলায় নাম' },
      { key: 'father_name_en', bn: 'পিতার নাম (ইংরেজি)', en: "Father's Name (English)", placeholder: 'English name' },
      { key: 'father_nid', bn: 'পিতার এনআইডি', en: "Father's NID", placeholder: 'NID / BRN' },
      { key: 'mother_name_bn', bn: 'মাতার নাম (বাংলা)', en: "Mother's Name (Bangla)", placeholder: 'বাংলায় নাম' },
      { key: 'mother_name_en', bn: 'মাতার নাম (ইংরেজি)', en: "Mother's Name (English)", placeholder: 'English name' },
      { key: 'mother_nid', bn: 'মাতার এনআইডি', en: "Mother's NID", placeholder: 'NID / BRN' },
    ],
  },
  {
    titleBn: 'ঠিকানা ও কার্যালয়',
    titleEn: 'Address & Office',
    fields: [
      { key: 'division', bn: 'বিভাগ', en: 'Division', placeholder: 'যেমন: ঢাকা' },
      { key: 'district', bn: 'জেলা', en: 'District', placeholder: 'যেমন: ঢাকা' },
      { key: 'upazila', bn: 'উপজেলা / সিটি কর্পোরেশন', en: 'Upazila / City Corp', placeholder: 'যেমন: ধানমন্ডি' },
      { key: 'office_name', bn: 'নিবন্ধক কার্যালয়', en: 'Registrar Office', placeholder: 'অফিসের নাম' },
      { key: 'address_bn', bn: 'পূর্ণ ঠিকানা (বাংলা)', en: 'Full Address (Bangla)', placeholder: 'বাসা, রোড, এলাকা' },
      { key: 'address_en', bn: 'পূর্ণ ঠিকানা (ইংরেজি)', en: 'Full Address (English)', placeholder: 'House, Road, Area' },
    ],
  },
  {
    titleBn: 'শিক্ষাগত তথ্য (SSC / HSC)',
    titleEn: 'Education (SSC / HSC)',
    fields: [
      { key: 'ssc_roll', bn: 'SSC রোল', en: 'SSC Roll', placeholder: '৬ ডিজিট রোল' },
      { key: 'ssc_board', bn: 'SSC বোর্ড', en: 'SSC Board', placeholder: 'Dhaka, Rajshahi...' },
      { key: 'hsc_roll', bn: 'HSC রোল', en: 'HSC Roll', placeholder: '৬ ডিজিট রোল' },
      { key: 'hsc_board', bn: 'HSC বোর্ড', en: 'HSC Board', placeholder: 'Dhaka, Rajshahi...' },
      { key: 'reg_no', bn: 'রেজিস্ট্রেশন নম্বর', en: 'Registration No', placeholder: 'রেজিস্ট্রেশন নম্বর' },
    ],
  },
]

const TOTAL_FIELDS = PROFILE_GROUPS.reduce((acc, g) => acc + g.fields.length, 0)

export default function LockerProfileCard({ userId, lang, refreshKey = 0 }: LockerProfileCardProps) {
  const isBn = lang === 'bn'
  const [fields, setFields] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [expanded, setExpanded] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    fetchLockerProfile(userId)
      .then((data) => {
        if (active) setFields(data)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [userId, refreshKey])

  const filledCount = PROFILE_GROUPS.reduce(
    (acc, g) => acc + g.fields.filter((f) => Boolean(fields[f.key]?.trim())).length,
    0
  )

  const handleSave = async () => {
    setSaving(true)
    setSavedNotice(false)
    try {
      const res = await updateLockerProfile(userId, fields)
      setFields(res.fields)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="border border-neutral-200 bg-white mb-6">
      <div
        className="px-4 py-3.5 bg-neutral-50 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#006A4E] text-white flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                {isBn ? 'আমার নাগরিক তথ্য ভল্ট (OCR ও ম্যানুয়াল ফিল্ড)' : 'My Citizen Info Vault (OCR & Manual Fields)'}
              </h3>
              <span className="text-[11px] font-mono font-bold px-2 py-0.5 bg-emerald-50 border border-emerald-300 text-[#006A4E]">
                {filledCount}/{TOTAL_FIELDS}
              </span>
            </div>
            <p className="text-xs text-neutral-600">
              {isBn
                ? 'ডকুমেন্ট আপলোড করলে OCR স্বয়ংক্রিয়ভাবে সংশ্লিষ্ট ঘর পূরণ করবে; বাকি ঘরগুলো এখানে হাতে লিখে সংরক্ষণ করুন।'
                : 'Uploading documents auto-fills matching fields via OCR; fill any remaining empty fields here.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            disabled={saving || loading}
            onClick={handleSave}
            className="px-3.5 py-2 bg-[#006A4E] hover:bg-[#004D38] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isBn ? 'তথ্য সংরক্ষণ করুন' : 'Save Fields'}</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="p-2 border border-neutral-300 bg-white text-neutral-700 cursor-pointer"
            aria-label="Toggle profile fields"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          <span>{isBn ? 'আপনার সকল তথ্য সংরক্ষিত হয়েছে — অটো-ফিলে এখন সরাসরি ব্যবহার হবে।' : 'Saved! Autofill will use these values automatically.'}</span>
        </div>
      )}

      {expanded && (
        <div className="p-4 space-y-5">
          {loading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-neutral-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{isBn ? 'তথ্য লোড হচ্ছে…' : 'Loading profile fields…'}</span>
            </div>
          ) : (
            PROFILE_GROUPS.map((group) => (
              <div key={group.titleEn} className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-700 border-b border-neutral-100 pb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#006A4E]" />
                  <span>{isBn ? group.titleBn : group.titleEn}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {group.fields.map((f) => {
                    const val = fields[f.key] || ''
                    const hasVal = val.trim().length > 0
                    return (
                      <div key={f.key} className="space-y-1">
                        <label className="flex items-center justify-between text-[11px] font-semibold text-neutral-700">
                          <span>{isBn ? f.bn : f.en}</span>
                          {hasVal && <CheckCircle2 className="w-3 h-3 text-[#006A4E]" />}
                        </label>
                        <input
                          type={f.type || 'text'}
                          value={val}
                          placeholder={f.placeholder}
                          onChange={(e) => setFields((prev) => ({ ...prev, [f.key]: e.target.value }))}
                          className={`w-full px-2.5 py-1.5 text-xs border transition-colors ${
                            hasVal
                              ? 'border-emerald-300 bg-emerald-50/30 text-neutral-900'
                              : 'border-neutral-300 bg-white text-neutral-900'
                          }`}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

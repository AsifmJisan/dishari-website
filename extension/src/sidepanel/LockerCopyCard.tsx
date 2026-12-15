import React, { useEffect, useMemo, useState } from 'react'

export interface LockerCopyCardProps {
  serviceSlug: string | null
  lang: 'bn' | 'en'
  onSessionExpired: () => void
}

const FIELD_LABELS: Record<string, { bn: string; en: string }> = {
  full_name_bn: { bn: 'নাম (বাংলা)', en: 'Name (Bangla)' },
  full_name_en: { bn: 'নাম (ইংরেজি)', en: 'Name (English)' },
  dob: { bn: 'জন্ম তারিখ', en: 'Date of Birth' },
  gender: { bn: 'লিঙ্গ', en: 'Gender' },
  blood_group: { bn: 'রক্তের গ্রুপ', en: 'Blood Group' },
  nid_number: { bn: 'এনআইডি নম্বর', en: 'NID Number' },
  br_number: { bn: 'জন্ম নিবন্ধন নম্বর', en: 'Birth Reg. No' },
  father_name_bn: { bn: 'পিতার নাম (বাংলা)', en: 'Father Name (BN)' },
  father_name_en: { bn: 'পিতার নাম (ইংরেজি)', en: 'Father Name (EN)' },
  father_nid: { bn: 'পিতার এনআইডি', en: 'Father NID' },
  mother_name_bn: { bn: 'মাতার নাম (বাংলা)', en: 'Mother Name (BN)' },
  mother_name_en: { bn: 'মাতার নাম (ইংরেজি)', en: 'Mother Name (EN)' },
  mother_nid: { bn: 'মাতার এনআইডি', en: 'Mother NID' },
  division: { bn: 'বিভাগ', en: 'Division' },
  district: { bn: 'জেলা', en: 'District' },
  upazila: { bn: 'উপজেলা / থানা', en: 'Upazila / Thana' },
  office_name: { bn: 'কার্যালয়', en: 'Office Name' },
  address_bn: { bn: 'ঠিকানা (বাংলা)', en: 'Address (BN)' },
  address_en: { bn: 'ঠিকানা (ইংরেজি)', en: 'Address (EN)' },
  tin_number: { bn: 'টিআইএন নম্বর', en: 'TIN Number' },
  reg_no: { bn: 'রেজিস্ট্রেশন নম্বর', en: 'Registration No' },
  ssc_roll: { bn: 'এসএসসি রোল', en: 'SSC Roll' },
  ssc_board: { bn: 'এসএসসি বোর্ড', en: 'SSC Board' },
  ssc_year: { bn: 'এসএসসি সাল', en: 'SSC Year' },
  hsc_roll: { bn: 'এইচএসসি রোল', en: 'HSC Roll' },
  hsc_board: { bn: 'এইচএসসি বোর্ড', en: 'HSC Board' },
  hsc_year: { bn: 'এইচএসসি সাল', en: 'HSC Year' },
}

const PRIORITY_BY_SERVICE: Record<string, string[]> = {
  passport: ['full_name_en', 'full_name_bn', 'dob', 'nid_number', 'br_number', 'gender', 'blood_group', 'father_name_en', 'mother_name_en', 'address_en', 'division', 'district'],
  'passport-renewal': ['full_name_en', 'dob', 'nid_number', 'father_name_en', 'mother_name_en', 'address_en'],
  'birth-registration': ['full_name_bn', 'full_name_en', 'dob', 'gender', 'division', 'district', 'upazila', 'office_name', 'address_bn', 'address_en', 'father_name_bn', 'father_nid', 'mother_name_bn', 'mother_nid'],
  'nid-correction': ['nid_number', 'full_name_bn', 'full_name_en', 'dob', 'blood_group', 'father_name_bn', 'mother_name_bn', 'address_bn'],
  'ssc-hsc-marksheet': ['hsc_roll', 'hsc_board', 'hsc_year', 'ssc_roll', 'ssc_board', 'ssc_year', 'reg_no'],
  'tin-certificate': ['full_name_en', 'nid_number', 'dob', 'father_name_en', 'mother_name_en', 'address_en', 'tin_number'],
}

export function LockerCopyCard({ serviceSlug, lang, onSessionExpired }: LockerCopyCardProps) {
  const isBn = lang === 'bn'
  const [fields, setFields] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(true)
  const [showAll, setShowAll] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.session) {
      setLoading(false)
      return
    }
    chrome.storage.session.get(['dishari_ext_token', 'dishari_ext_api_base'], async (res) => {
      const token = res.dishari_ext_token as string | undefined
      const apiBase = (res.dishari_ext_api_base as string | undefined) || 'https://dishari-website.onrender.com/api'
      if (!token) {
        setLoading(false)
        return
      }
      try {
        const r = await fetch(`${apiBase}/locker/profile`, {
          credentials: 'omit',
          headers: { Authorization: `Bearer ${token}` },
        })
        if (r.status === 401) {
          onSessionExpired()
          return
        }
        const json = await r.json().catch(() => ({}))
        if (r.ok && json?.fields && typeof json.fields === 'object') {
          setFields(json.fields as Record<string, string>)
        }
      } catch {
        // Ignore network error
      } finally {
        setLoading(false)
      }
    })
  }, [serviceSlug])

  const entries = useMemo(() => {
    const nonEmpty = Object.entries(fields).filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
    const priority = serviceSlug ? PRIORITY_BY_SERVICE[serviceSlug] : undefined
    if (!priority || showAll) {
      return nonEmpty
    }
    const prioritized = priority
      .filter((k) => fields[k] && fields[k].trim().length > 0)
      .map((k) => [k, fields[k]] as [string, string])
    return prioritized.length > 0 ? prioritized : nonEmpty.slice(0, 8)
  }, [fields, serviceSlug, showAll])

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500)
    } catch {
      // Clipboard write unavailable
    }
  }

  return (
    <section className="locker-copy-card" data-testid="locker-copy-card">
      <div className="locker-copy-head">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="locker-copy-toggle"
        >
          <span>{isBn ? 'লকার তথ্য (কপি-পেস্ট)' : 'Locker Info (Copy & Paste)'}</span>
          <span>{expanded ? '▾' : '▸'}</span>
        </button>
        {expanded && Object.keys(fields).length > 0 && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="guide-lang-btn"
          >
            {showAll ? (isBn ? 'প্রয়োজনীয়' : 'Relevant') : isBn ? 'সব দেখুন' : 'Show all'}
          </button>
        )}
      </div>

      {expanded && (
        <div className="locker-copy-body">
          {loading ? (
            <p className="text-secondary" style={{ fontSize: '13px', margin: 0 }}>
              {isBn ? 'লকার তথ্য লোড হচ্ছে…' : 'Loading locker info…'}
            </p>
          ) : entries.length === 0 ? (
            <p className="text-secondary" style={{ fontSize: '13px', margin: 0 }}>
              {isBn
                ? 'লকারে এখনো কোনো তথ্য সংরক্ষিত নেই। ড্যাশবোর্ডের লকার ট্যাব থেকে নথি যোগ করুন।'
                : 'No locker fields saved yet. Add documents in Dashboard → Locker.'}
            </p>
          ) : (
            <div className="locker-copy-list">
              {entries.map(([key, val]) => {
                const label = FIELD_LABELS[key]
                  ? isBn
                    ? FIELD_LABELS[key].bn
                    : FIELD_LABELS[key].en
                  : key
                return (
                  <div key={key} className="locker-copy-row">
                    <div className="locker-copy-meta">
                      <span className="locker-copy-label">{label}</span>
                      <span className="locker-copy-val">{val}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(key, val)}
                      className="locker-copy-btn"
                    >
                      {copiedKey === key ? (isBn ? 'কপি ✓' : 'Copied ✓') : isBn ? 'কপি' : 'Copy'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

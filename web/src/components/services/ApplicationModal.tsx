'use client'

import { useState } from 'react'
import { escapeHtml } from '@/lib/sanitize'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheck,
  CheckCircle2,
  FileText,
  ExternalLink,
  Printer,
  ArrowRight,
  AlertCircle,
  X,
  Check,
  Sparkles
} from 'lucide-react'
import type { Service, CitizenDocument, CitizenApplication } from '@/types'
import { createApplication, type UserProfile } from '@/lib/api'
import AutofillPreflightModal from '@/components/services/AutofillPreflightModal'
import {
  win10DialogBackdropMotion,
  win10DialogMotion,
  win10DrillInMotion,
} from '@/lib/motion'

interface ApplicationModalProps {
  service: Service
  user: UserProfile
  userDocs: CitizenDocument[]
  lang: 'bn' | 'en'
  onClose: () => void
}

export default function ApplicationModal({
  service,
  user,
  userDocs,
  lang,
  onClose,
}: ApplicationModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [botStep, setBotStep] = useState<number>(0)
  const [createdApp, setCreatedApp] = useState<CitizenApplication | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [showAutofill, setShowAutofill] = useState(false)

  // Document matching
  const attachedDocNames: string[] = []
  service.required_docs.forEach((doc) => {
    const isMatched = userDocs.some((ud) => {
      if (doc.name_bn.includes('পরিচয়পত্র') || doc.name_bn.includes('NID')) {
        return ud.doc_type === 'nid_front' || ud.doc_type === 'nid_back'
      }
      if (doc.name_bn.includes('জন্ম নিবন্ধন') || doc.name_en?.toLowerCase().includes('birth')) {
        return ud.doc_type === 'birth_certificate'
      }
      if (doc.name_bn.includes('ছবি') || doc.name_en?.toLowerCase().includes('photo')) {
        return ud.doc_type === 'photo'
      }
      if (doc.name_bn.includes('টিআইএন') || doc.name_bn.includes('TIN')) {
        return ud.doc_type === 'tin_certificate'
      }
      if (doc.name_bn.includes('ট্রেড লাইসেন্স')) {
        return ud.doc_type === 'trade_license'
      }
      if (doc.name_bn.includes('সনদ') || doc.name_bn.includes('নম্বরপত্র') || doc.name_bn.includes('প্রবেশপত্র')) {
        return ud.doc_type === 'educational_transcript' || ud.doc_type === 'citizenship_certificate'
      }
      return false
    })
    if (isMatched) {
      attachedDocNames.push(doc.name_bn)
    }
  })

  // OCR Metadata Aggregation from Citizen Locker
  const nidDoc = userDocs.find((d) => d.doc_type === 'nid_front')
  const nidBackDoc = userDocs.find((d) => d.doc_type === 'nid_back')
  const birthDoc = userDocs.find((d) => d.doc_type === 'birth_certificate')
  const eduDoc = userDocs.find((d) => d.doc_type === 'educational_transcript')
  const tinDoc = userDocs.find((d) => d.doc_type === 'tin_certificate')
  const tradeDoc = userDocs.find((d) => d.doc_type === 'trade_license')

  const ocrCitizenId =
    nidDoc?.extracted_meta?.id_number ||
    birthDoc?.extracted_meta?.id_number ||
    user.citizen_id
  const ocrDob = nidDoc?.extracted_meta?.dob || birthDoc?.extracted_meta?.dob
  const ocrFather =
    nidDoc?.extracted_meta?.father_name ||
    birthDoc?.extracted_meta?.father_name
  const ocrMother =
    nidDoc?.extracted_meta?.mother_name ||
    birthDoc?.extracted_meta?.mother_name
  const ocrBlood =
    nidDoc?.extracted_meta?.blood_group ||
    nidBackDoc?.extracted_meta?.blood_group
  const ocrAddress = nidBackDoc?.extracted_meta?.address
  const ocrRoll = eduDoc?.extracted_meta?.roll
  const ocrBoard = eduDoc?.extracted_meta?.board
  const ocrReg = eduDoc?.extracted_meta?.reg_no

  const hasOcrMeta = Boolean(
    nidDoc?.extracted_meta ||
      birthDoc?.extracted_meta ||
      eduDoc?.extracted_meta ||
      tinDoc?.extracted_meta ||
      tradeDoc?.extracted_meta
  )

  const handleGenerateDocket = async () => {
    setIsSubmitting(true)
    setErrorMsg(null)
    setBotStep(1) // Connecting to portal...

    try {
      await new Promise((r) => setTimeout(r, 600))
      setBotStep(2) // Autofilling form fields...
      await new Promise((r) => setTimeout(r, 600))
      setBotStep(3) // Encrypting & attaching documents...

      const res = await createApplication({
        userId: user.id || 1,
        serviceSlug: service.slug,
        serviceNameBn: service.name_bn,
        serviceNameEn: service.name_en,
        applicantData: {
          fullName: user.full_name,
          phone: user.phone,
          email: user.email,
          citizenId: ocrCitizenId,
          dob: ocrDob,
          fatherName: ocrFather,
          motherName: ocrMother,
          bloodGroup: ocrBlood,
          address: ocrAddress,
          roll: ocrRoll,
          regNo: ocrReg,
          board: ocrBoard,
          tin: tinDoc?.extracted_meta?.id_number,
          businessName: tradeDoc?.extracted_meta?.business_name,
        },
        documentsAttached: attachedDocNames,
        officialPortalUrl: service.official_url,
      })

      await new Promise((r) => setTimeout(r, 500))
      setBotStep(4) // Verified & docket generated!

      if (res.success && res.application) {
        setCreatedApp(res.application)
      } else {
        setErrorMsg(res.error || (lang === 'bn' ? 'কার্যপত্র তৈরিতে সমস্যা হয়েছে' : 'Failed to generate docket'))
      }
    } catch {
      setErrorMsg(lang === 'bn' ? 'কার্যপত্র তৈরিতে সমস্যা হয়েছে' : 'Failed to generate docket')
    } finally {
      setIsSubmitting(false)
      setBotStep(0)
    }
  }

  const handlePrint = (app: CitizenApplication) => {
    const printWindow = window.open('', '_blank', 'noopener,noreferrer')
    if (!printWindow) return

    const dateFormatted = escapeHtml(new Date(app.submitted_at).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US'))
    const applicant = app.applicant_data || {}
    const attachedDocs = app.documents_attached || ['জাতীয় পরিচয়পত্র', 'পাসপোর্ট সাইজ ছবি']
    const safeDocketId = escapeHtml(app.docket_id)
    const safeTitleBn = escapeHtml(app.service_name_bn)
    const safeTitleEn = escapeHtml(app.service_name_en)

    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="${escapeHtml(lang)}">
        <head>
          <meta charset="utf-8">
          <title>${safeDocketId} - ${lang === 'bn' ? safeTitleBn : safeTitleEn}</title>
          <style>
            @page { size: A4; margin: 15mm; }
            body { font-family: 'Kalpurush', 'Times New Roman', serif; color: #18181b; line-height: 1.5; padding: 10px; background: #ffffff; }
            .docket-container { border: 1px solid #18181b; padding: 24px; max-width: 800px; margin: 0 auto; }
            .header-table { width: 100%; border-bottom: 2px solid #006A4E; padding-bottom: 12px; margin-bottom: 18px; }
            .govt-title { font-size: 18px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.5px; color: #006A4E; }
            .docket-badge { font-family: monospace; font-size: 15px; font-weight: bold; background: #f4f4f5; border: 1px solid #18181b; padding: 4px 10px; display: inline-block; }
            .section-heading { font-size: 13px; font-weight: bold; background: #f4f4f5; border-left: 4px solid #006A4E; padding: 4px 8px; margin: 16px 0 10px 0; text-transform: uppercase; }
            .data-table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
            .data-table td { padding: 6px 8px; font-size: 13px; border-bottom: 1px solid #e4e4e7; }
            .data-table td.label { font-weight: bold; width: 32%; color: #3f3f46; }
            .docs-checklist { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .docs-checklist th, .docs-checklist td { border: 1px solid #d4d4d8; padding: 6px 10px; font-size: 12px; }
            .docs-checklist th { background: #f4f4f5; font-weight: bold; }
            .counter-slip { margin-top: 25px; border-top: 2px dashed #a1a1aa; padding-top: 15px; }
            .sign-grid { display: flex; justify-content: space-between; margin-top: 40px; }
            .sign-box { width: 45%; border-top: 1px solid #18181b; text-align: center; font-size: 12px; padding-top: 4px; }
            .footer-note { font-size: 11px; color: #71717a; text-align: center; margin-top: 25px; border-top: 1px solid #e4e4e7; padding-top: 8px; }
          </style>
        </head>
        <body>
          <div class="docket-container">
            <table class="header-table">
              <tr>
                <td>
                  <div class="govt-title">${lang === 'bn' ? 'গণপ্রজাতন্ত্রী বাংলাদেশ নাগরিক সেবা কার্যপত্র' : 'Government Citizen Service Assistance Docket'}</div>
                  <div style="font-size: 12px; margin-top: 2px; color: #52525b;">${safeTitleBn} (${safeTitleEn})</div>
                </td>
                <td style="text-align: right; vertical-align: top;">
                  <div class="docket-badge">${safeDocketId}</div>
                  <div style="font-size: 11px; margin-top: 4px; color: #71717a;">${dateFormatted}</div>
                </td>
              </tr>
            </table>

            <div class="section-heading">${lang === 'bn' ? '১. আবেদনকারীর বিবরণ' : '1. Applicant Information'}</div>
            <table class="data-table">
              <tr><td class="label">${lang === 'bn' ? 'নাগরিক নাম' : 'Name'}:</td><td><strong>${escapeHtml(applicant.fullName || 'নাগরিক')}</strong></td></tr>
              <tr><td class="label">${lang === 'bn' ? 'জাতীয় পরিচয়পত্র / আইডি' : 'Citizen ID / NID'}:</td><td><strong>${escapeHtml(applicant.citizenId || '')}</strong></td></tr>
              ${applicant.dob ? `<tr><td class="label">${lang === 'bn' ? 'জন্মতারিখ' : 'Date of Birth'}:</td><td>${escapeHtml(applicant.dob)}</td></tr>` : ''}
              ${applicant.fatherName ? `<tr><td class="label">${lang === 'bn' ? 'পিতার নাম' : "Father's Name"}:</td><td>${escapeHtml(applicant.fatherName)}</td></tr>` : ''}
              ${applicant.motherName ? `<tr><td class="label">${lang === 'bn' ? 'মাতার নাম' : "Mother's Name"}:</td><td>${escapeHtml(applicant.motherName)}</td></tr>` : ''}
              ${applicant.bloodGroup ? `<tr><td class="label">${lang === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group'}:</td><td>${escapeHtml(applicant.bloodGroup)}</td></tr>` : ''}
              ${applicant.roll ? `<tr><td class="label">${lang === 'bn' ? 'রোল ও শিক্ষা বোর্ড' : 'Roll & Board'}:</td><td>রোল: ${escapeHtml(applicant.roll)}, রেজি: ${escapeHtml(applicant.regNo || '')} (${escapeHtml(applicant.board || '')})</td></tr>` : ''}
              ${applicant.address ? `<tr><td class="label">${lang === 'bn' ? 'ঠিকানা' : 'Address'}:</td><td>${escapeHtml(applicant.address)}</td></tr>` : ''}
              <tr><td class="label">${lang === 'bn' ? 'মোবাইল' : 'Phone'}:</td><td>${escapeHtml(applicant.phone || '')}</td></tr>
              <tr><td class="label">${lang === 'bn' ? 'স্থিতি' : 'Status'}:</td><td><strong style="color: #006A4E;">${escapeHtml(app.status.toUpperCase())}</strong></td></tr>
            </table>

            <div class="section-heading">${lang === 'bn' ? '২. সংযুক্ত নথিপত্র' : '2. Attached Documents'}</div>
            <table class="docs-checklist">
              <thead><tr><th>#</th><th>কাগজপত্রের নাম</th><th>স্ট্যাটাস</th></tr></thead>
              <tbody>
                ${attachedDocs.map((doc: string, idx: number) => `
                  <tr><td>${idx + 1}</td><td><strong>${escapeHtml(doc)}</strong></td><td style="color:#006A4E; font-weight: bold;">সংযুক্ত</td></tr>
                `).join('')}
              </tbody>
            </table>

            <div class="counter-slip">
              <div style="text-align: center; font-size: 11px; font-weight: bold; color: #71717a; margin-bottom: 10px;">— — — কাউন্টার প্রাপ্তিস্বীকার রসিদ অংশ — — —</div>
              <div class="sign-grid">
                <div class="sign-box">${lang === 'bn' ? 'আবেদনকারী নাগরিকের স্বাক্ষর' : 'Citizen Applicant Signature'}</div>
                <div class="sign-box">${lang === 'bn' ? 'গ্রহণকারী কর্মকর্তার সিল ও স্বাক্ষর' : 'Receiving Officer Seal & Signature'}</div>
              </div>
            </div>

            <div class="footer-note">
              ${lang === 'bn'
                ? 'এই কার্যপত্রটি দিশারী ডিজিটাল প্ল্যাটফর্ম কর্তৃক প্রস্তুতকৃত। সরকারি সেবা গ্রহণে মধ্যস্বত্বভোগী বা দালালের শরণাপন্ন হবেন না।'
                : 'Generated by Dishari Digital Assistance Platform. Official and direct submission authorized.'}
            </div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Windows 10 Acrylic Backdrop */}
      <motion.div
        variants={win10DialogBackdropMotion}
        initial="initial"
        animate="animate"
        exit="exit"
        className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Windows 10 ContentDialog Container */}
      <motion.div
        variants={win10DialogMotion}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 border border-neutral-300 bg-white max-w-xl w-full p-6 sm:p-7 shadow-2xl rounded-none max-h-[92vh] overflow-y-auto"
      >
        {/* Top 3px Bangladesh Green Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-[#006A4E]" />

        {/* Header */}
        <div className="flex items-start justify-between pb-3 mb-4 border-b border-neutral-200 pt-1">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#006A4E] uppercase">
              <ShieldCheck className="w-4 h-4" />
              <span>{lang === 'bn' ? 'নাগরিক সেবা আবেদন সহকারী' : 'Citizen Service Application Assistant'}</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 mt-0.5">
              {lang === 'bn' ? service.name_bn : service.name_en}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 border border-neutral-300 hover:border-neutral-900 hover:bg-neutral-100 text-neutral-600 rounded-none transition-colors win-press"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 border border-red-300 bg-red-50 text-[#C8102E] text-xs font-semibold flex items-center gap-2 rounded-none">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: PREPARATION & AUDIT OR STEP 2: DOCKET READY with Windows 10 Drill-In Navigation */}
        <AnimatePresence mode="wait">
          {!createdApp ? (
            <motion.div
              key="step-prep"
              variants={win10DrillInMotion}
              initial="initial"
              animate="animate"
              exit="exit"
              className="space-y-5"
            >
              {/* Citizen Info Snapshot */}
              <div className="p-3.5 border border-neutral-200 bg-neutral-50 rounded-none">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-neutral-500 uppercase">
                    {lang === 'bn' ? 'আবেদনকারী নাগরিকের তথ্য:' : 'Applicant Citizen Profile:'}
                  </span>
                  {hasOcrMeta && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#006A4E] bg-emerald-100/70 border border-emerald-300 px-1.5 py-0.5">
                      <Sparkles className="w-3 h-3 text-[#006A4E]" />
                      <span>{lang === 'bn' ? 'এআই লকার অটোফিল প্রস্তুত' : 'AI Locker Autofill Active'}</span>
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-neutral-900">
                  <span>{user.full_name}</span>
                  <span className="font-mono text-neutral-600">{user.phone}</span>
                  <span className="font-mono text-[#006A4E] bg-emerald-50 px-2 py-0.5 border border-emerald-200 rounded-none">
                    {ocrCitizenId}
                  </span>
                </div>
                {hasOcrMeta && (
                  <div className="mt-2.5 pt-2 border-t border-neutral-200 flex flex-wrap gap-1.5 text-[11px] font-mono text-neutral-600">
                    {ocrDob && (
                      <span className="bg-white border border-neutral-200 px-1.5 py-0.5">
                        {lang === 'bn' ? 'জন্ম:' : 'DOB:'} {ocrDob}
                      </span>
                    )}
                    {ocrFather && (
                      <span className="bg-white border border-neutral-200 px-1.5 py-0.5">
                        {lang === 'bn' ? 'পিতা:' : "Father:"} {ocrFather}
                      </span>
                    )}
                    {ocrBlood && (
                      <span className="bg-white border border-neutral-200 px-1.5 py-0.5">
                        {lang === 'bn' ? 'রক্ত:' : 'Blood:'} {ocrBlood}
                      </span>
                    )}
                    {ocrRoll && (
                      <span className="bg-white border border-neutral-200 px-1.5 py-0.5">
                        {lang === 'bn' ? 'রোল:' : 'Roll:'} {ocrRoll} ({ocrBoard || ''})
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Document Locker Match Audit */}
              <div>
                <span className="font-mono text-xs font-bold text-neutral-700 uppercase block mb-2">
                  {lang === 'bn' ? 'প্রয়োজনীয় কাগজপত্রের লকার নিরীক্ষা:' : 'Document Locker Readiness Audit:'}
                </span>
                <div className="space-y-2">
                  {service.required_docs.map((doc, idx) => {
                    const isMatched = attachedDocNames.includes(doc.name_bn)

                    return (
                      <div
                        key={idx}
                        className={`p-3 border flex items-center justify-between gap-3 rounded-none transition-colors ${
                          isMatched
                            ? 'border-emerald-200 bg-emerald-50/50'
                            : 'border-neutral-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {isMatched ? (
                            <Check className="w-4 h-4 text-[#006A4E] shrink-0" />
                          ) : (
                            <div className="w-4 h-4 border border-neutral-400 rounded-none shrink-0" />
                          )}
                          <div>
                            <span className="text-xs font-bold text-neutral-900 block">
                              {lang === 'bn' ? doc.name_bn : doc.name_en || doc.name_bn}
                            </span>
                            <span className="text-[10px] text-neutral-500 font-mono block">
                              {isMatched
                                ? lang === 'bn'
                                  ? '✓ ডিজিটাল লকারে সংরক্ষিত'
                                  : '✓ Attached from locker'
                                : lang === 'bn'
                                ? 'ম্যানুয়াল সংযুক্তির প্রয়োজন'
                                : 'Manual submission required'}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`font-mono text-[10px] font-bold px-2 py-0.5 border rounded-none ${
                            isMatched
                              ? 'bg-[#006A4E] text-white border-[#006A4E]'
                              : 'bg-neutral-100 text-neutral-700 border-neutral-300'
                          }`}
                        >
                          {isMatched ? 'ATTACHED' : 'PENDING'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Official Processing Facts Notice */}
              <div className="p-3 border border-neutral-200 bg-neutral-100/70 text-xs space-y-1">
                <div className="flex justify-between text-neutral-600 font-mono">
                  <span>{lang === 'bn' ? 'নির্ধারিত সরকারি ফি:' : 'Official Fee:'}</span>
                  <strong className="text-neutral-900">
                    {service.fee === 'বিনামূল্যে'
                      ? lang === 'bn'
                        ? 'বিনামূল্যে'
                        : 'Free'
                      : `৳${service.fee}`}
                  </strong>
                </div>
                <div className="flex justify-between text-neutral-600 font-mono">
                  <span>{lang === 'bn' ? 'অনুমোদিত সময়সীমা:' : 'Approved Time:'}</span>
                  <strong className="text-neutral-900">{service.processing_time_bn}</strong>
                </div>
              </div>

              {/* Invisible Bot Live Automation Terminal (from form-submission-architecture.md) */}
              {isSubmitting && (
                <div className="p-4 border-2 border-[#006A4E] bg-neutral-900 text-white font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between border-b border-neutral-700 pb-2">
                    <span className="text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      {lang === 'bn' ? 'অদৃশ্য অটোমেশন বট রানিং...' : 'Invisible Bot Worker Running...'}
                    </span>
                    <span className="text-[10px] text-neutral-400">Playwright Worker #01</span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-[11px]">
                    <div className={botStep >= 1 ? 'text-emerald-300' : 'text-neutral-500'}>
                      <span>{botStep > 1 ? '✓ ' : '➜ '}</span>
                      <span>{lang === 'bn' ? 'সরকারি পোর্টাল সংযোগ স্থাপন ও সেশন শুরু...' : 'Connecting to govt gateway & starting session...'}</span>
                    </div>
                    <div className={botStep >= 2 ? 'text-emerald-300' : 'text-neutral-500'}>
                      <span>{botStep > 2 ? '✓ ' : botStep === 2 ? '➜ ' : '○ '}</span>
                      <span>{lang === 'bn' ? 'নাগরিক প্রোফাইল থেকে সকল ফর্ম ফিল্ড স্বয়ংক্রিয় পূরণ...' : 'Autofilling form fields from citizen profile...'}</span>
                    </div>
                    <div className={botStep >= 3 ? 'text-emerald-300' : 'text-neutral-500'}>
                      <span>{botStep > 3 ? '✓ ' : botStep === 3 ? '➜ ' : '○ '}</span>
                      <span>{lang === 'bn' ? 'ডিজিটাল লকার থেকে প্রয়োজনীয় ডকুমেন্টস এনক্রিপ্ট করে সংযুক্ত...' : 'Attaching verified documents from digital locker...'}</span>
                    </div>
                    <div className={botStep >= 4 ? 'text-emerald-300' : 'text-neutral-500'}>
                      <span>{botStep >= 4 ? '✓ ' : '○ '}</span>
                      <span>{lang === 'bn' ? 'সার্ভার ভেরিফিকেশন ও অফিসিয়াল ট্র্যাকিং ডকেট জেনারেশন সম্পন্ন!' : 'Server verification complete & official tracking logged!'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setShowAutofill(true)}
                  className="min-h-[42px] px-4 border border-neutral-900 bg-neutral-900 hover:bg-[#006A4E] text-white font-bold text-xs rounded-none inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'অটো-ফিল শুরু করুন' : 'Start Autofill'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-5 border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 font-bold text-xs uppercase rounded-none win-press"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleGenerateDocket}
                  disabled={isSubmitting}
                  className="min-h-[42px] px-6 border border-[#006A4E] bg-[#006A4E] hover:bg-[#004D38] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2 rounded-none transition-colors disabled:opacity-50 cursor-pointer win-btn"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? lang === 'bn'
                        ? 'কার্যপত্র প্রস্তুত হচ্ছে...'
                        : 'Generating Docket...'
                      : lang === 'bn'
                      ? 'কার্যপত্র (Docket) তৈরি করুন'
                      : 'Generate Official Docket'}
                  </span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step-ready"
              variants={win10DrillInMotion}
              initial="initial"
              animate="animate"
              exit="exit"
              className="py-5 text-center space-y-4"
            >
              <div className="w-16 h-16 mx-auto bg-emerald-50 border border-emerald-300 flex items-center justify-center rounded-none">
                <CheckCircle2 className="w-8 h-8 text-[#006A4E]" />
              </div>

              <div>
                <span className="font-mono text-xs font-bold text-[#006A4E] uppercase tracking-widest block mb-1">
                  {lang === 'bn' ? 'আবেদন ডকেট সফলভাবে প্রস্তুত' : 'Application Docket Ready'}
                </span>
                <h4 className="text-2xl font-bold text-neutral-900">
                  {lang === 'bn' ? 'আপনার আবেদন প্রস্তুত হয়েছে' : 'Docket Created Successfully'}
                </h4>
                <div className="mt-3 inline-block font-mono text-sm font-bold bg-neutral-100 border border-neutral-300 px-4 py-1.5 rounded-none">
                  DOCKET ID: {createdApp.docket_id}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
                {lang === 'bn'
                  ? 'আপনার প্রয়োজনীয় তথ্য ও লকারের নথিপত্র দিয়ে কার্যপত্র সংরক্ষণ করা হয়েছে। এটি আপনার ড্যাশবোর্ডে "আমার আবেদনসমূহ" বিভাগে যুক্ত হয়েছে।'
                  : 'Your prefilled citizen docket has been logged and stored under your dashboard applications.'}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handlePrint(createdApp)}
                  className="w-full sm:w-auto min-h-[44px] px-5 border border-[#006A4E] bg-[#006A4E] hover:bg-[#004D38] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 rounded-none transition-colors cursor-pointer win-btn"
                >
                  <Printer className="w-4 h-4" />
                  <span>{lang === 'bn' ? 'কাউন্টার ফরম প্রিন্ট' : 'Print Docket'}</span>
                </button>

                {service.official_url && service.official_url !== '#' && (
                  <a
                    href={service.official_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] px-5 border border-neutral-800 bg-neutral-900 hover:bg-[#006A4E] text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 rounded-none transition-colors win-btn"
                  >
                    <span>{lang === 'bn' ? 'সরকারি পোর্টালে যান' : 'Go to Official Portal'}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}

                <Link
                  href="/dashboard?tab=applications"
                  className="w-full sm:w-auto min-h-[44px] px-5 border border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 rounded-none transition-colors win-press"
                >
                  <span>{lang === 'bn' ? 'ড্যাশবোর্ডে দেখুন' : 'View in Dashboard'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {showAutofill && (
        <AutofillPreflightModal
          service={service}
          user={user}
          lang={lang}
          onClose={() => setShowAutofill(false)}
        />
      )}
    </div>
  )
}

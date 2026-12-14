'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Copy, FileText, AlertCircle } from 'lucide-react'
import type { FillPlan } from '@/types'
import { BIRTH_REG_DOCKET_GROUPS } from '@/lib/embed-portal'

interface DocketCopyPanelProps {
  plan: FillPlan | null
  lang: 'bn' | 'en'
}

export default function DocketCopyPanel({ plan, lang }: DocketCopyPanelProps) {
  const isBn = lang === 'bn'
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      // Clipboard unavailable
    }
  }

  if (!plan) {
    return (
      <div className="p-3 bg-white border border-neutral-300 text-sm text-neutral-600">
        {isBn ? 'আপনার ডকেট লোড হচ্ছে…' : 'Loading your docket…'}
      </div>
    )
  }

  const filesByKey = new Map(plan.files.map((f) => [f.key, f]))

  return (
    <div className="space-y-4">
      {copiedKey && (
        <div
          role="status"
          aria-live="polite"
          className="px-3 py-2 bg-[#006A4E] text-white text-xs font-medium"
        >
          {isBn ? 'কপি হয়েছে' : 'Copied'}
        </div>
      )}

      {BIRTH_REG_DOCKET_GROUPS.map((group) => (
        <div key={group.id} className="bg-white border border-neutral-300">
          <div className="px-3 py-2 bg-[#F2F2F2] border-b border-neutral-300 text-sm font-semibold text-[#1A1A1A]">
            {isBn ? group.titleBn : group.titleEn}
          </div>
          <ul className="divide-y divide-neutral-200">
            {group.fields.map((field) => {
              if (field.isFile) {
                const file = filesByKey.get(field.key)
                return (
                  <li key={field.key} className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-[#4D4D4D]">{isBn ? field.labelBn : field.labelEn}</div>
                      {file ? (
                        <div className="text-sm text-[#1A1A1A] flex items-center gap-1.5 mt-0.5 truncate">
                          <FileText className="w-3.5 h-3.5 text-[#006A4E] shrink-0" />
                          <span className="truncate">{file.fileName}</span>
                        </div>
                      ) : (
                        <div className="text-xs text-[#C8102E] flex items-center gap-1 mt-0.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{isBn ? 'লকারে নেই' : 'Missing in locker'}</span>
                        </div>
                      )}
                    </div>
                    {!file && (
                      <Link
                        href="/dashboard?tab=locker"
                        className="shrink-0 px-2.5 py-1.5 border border-[#C8102E] text-[#C8102E] text-xs font-semibold hover:bg-[#C8102E] hover:text-white transition-colors"
                      >
                        {isBn ? 'দিশারীতে যোগ করুন' : 'Add in Dishari'}
                      </Link>
                    )}
                  </li>
                )
              }

              const rawVal = plan.values[field.key]
              const strVal = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : ''

              return (
                <li key={field.key} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-[#4D4D4D]">{isBn ? field.labelBn : field.labelEn}</div>
                    {strVal ? (
                      <div className="text-sm text-[#1A1A1A] mt-0.5 break-words">{strVal}</div>
                    ) : (
                      <div className="text-xs text-[#C8102E] flex items-center gap-1 mt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{isBn ? 'তথ্য নেই' : 'Missing'}</span>
                      </div>
                    )}
                  </div>

                  {strVal ? (
                    <button
                      type="button"
                      onClick={() => handleCopy(field.key, strVal)}
                      className="shrink-0 min-h-[36px] px-2.5 py-1.5 border border-[#767676] bg-white hover:bg-[#F2F2F2] text-[#1A1A1A] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === field.key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#006A4E]" />
                          <span>{isBn ? 'কপি হয়েছে' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isBn ? 'কপি করুন' : 'Copy'}</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <Link
                      href="/dashboard?tab=locker"
                      className="shrink-0 px-2.5 py-1.5 border border-[#C8102E] text-[#C8102E] text-xs font-semibold hover:bg-[#C8102E] hover:text-white transition-colors"
                    >
                      {isBn ? 'দিশারীতে যোগ করুন' : 'Add in Dishari'}
                    </Link>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}

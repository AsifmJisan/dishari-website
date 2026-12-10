'use client'

import { CheckCircle2, Puzzle } from 'lucide-react'
import { useDishariExtension } from '@/lib/extension-bridge'

interface ExtensionStatusBadgeProps {
  lang: 'bn' | 'en'
}

export default function ExtensionStatusBadge({ lang }: ExtensionStatusBadgeProps) {
  const { connected, version } = useDishariExtension()

  if (connected) {
    return (
      <span
        data-testid="extension-status-connected"
        className="inline-flex items-center gap-1.5 border border-emerald-300 bg-emerald-50 text-emerald-900 px-2.5 py-1.5 text-xs font-semibold rounded-none"
        title={version ? `Dishari Autofill v${version}` : 'Dishari Autofill'}
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
        <span>{lang === 'bn' ? 'এক্সটেনশন সংযুক্ত' : 'Extension connected'}</span>
      </span>
    )
  }

  return (
    <span
      data-testid="extension-status-disconnected"
      className="inline-flex items-center gap-1.5 border border-neutral-300 bg-neutral-100 text-neutral-600 px-2.5 py-1.5 text-xs font-medium rounded-none"
    >
      <Puzzle className="w-3.5 h-3.5 text-neutral-500" />
      <span>{lang === 'bn' ? 'এক্সটেনশন সংযুক্ত নয়' : 'Extension not connected'}</span>
    </span>
  )
}

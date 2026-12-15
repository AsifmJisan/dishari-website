'use client'

import { useEffect, useState } from 'react'
import { Hand } from 'lucide-react'
import { formatNumber } from '@/lib/utils'
import { BIRTH_REG_DOCKET_GROUPS, type EmbeddedPanelView } from '@/lib/embed-portal'

interface AnimatedRunStepperProps {
  view: EmbeddedPanelView
  isBn: boolean
}

export default function AnimatedRunStepper({ view, isBn }: AnimatedRunStepperProps) {
  const [typedText, setTypedText] = useState(view.lastActionBn || '')

  // Typewriter narration (~25ms/char, instant under prefers-reduced-motion)
  useEffect(() => {
    const full = view.lastActionBn || ''
    if (!full) {
      setTypedText('')
      return
    }
    const reduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      setTypedText(full)
      return
    }
    setTypedText('')
    let idx = 0
    const timer = window.setInterval(() => {
      idx += 1
      setTypedText(full.slice(0, idx))
      if (idx >= full.length) window.clearInterval(timer)
    }, 25)
    return () => window.clearInterval(timer)
  }, [view.lastActionBn])

  const isCaptchaTurn = view.screen === 'needs_you' && view.needsYouKind === 'captcha'
  const isSubmitTurn = view.screen === 'review'

  const roadmapSteps = BIRTH_REG_DOCKET_GROUPS.map((g, idx) => {
    const stepNumber = idx + 1
    const status =
      view.screen === 'done' || view.screen === 'review' || stepNumber < view.stepIndex
        ? 'done'
        : stepNumber === view.stepIndex
          ? 'active'
          : 'pending'
    return {
      id: g.id,
      stepNumber,
      titleBn: isBn ? g.titleBn : g.titleEn,
      fieldCount: g.fields.length,
      status,
    }
  })

  return (
    <div className="bg-white border border-[#767676] p-3.5 space-y-3">
      <style>{`
        @keyframes dishariCheckDraw {
          from { stroke-dashoffset: 24; }
          to { stroke-dashoffset: 0; }
        }
        .dishari-check-path {
          stroke-dasharray: 24;
          stroke-dashoffset: 0;
          animation: dishariCheckDraw 350ms ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .dishari-check-path { animation: none; }
        }
      `}</style>

      {/* Typewriter Narration */}
      <div className="text-xs font-semibold text-[#006A4E] min-h-[18px]" aria-live="polite">
        {typedText}
      </div>

      {/* Roadmap (Plan + Doing + Done) */}
      <ol className="space-y-2">
        {roadmapSteps.map((s) => {
          const isDone = s.status === 'done'
          const isActive = s.status === 'active'
          return (
            <li
              key={s.id}
              className={`border px-2.5 py-2 text-xs transition-colors ${
                isActive
                  ? 'border-[#006A4E] bg-[#F0FAF5] ring-2 ring-[#006A4E]/30'
                  : isDone
                    ? 'border-neutral-200 bg-neutral-50 text-neutral-600'
                    : 'border-neutral-200 bg-white text-neutral-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold">
                  {isDone ? (
                    <svg className="w-4 h-4 text-[#006A4E] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <path className="dishari-check-path" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span
                      className={`w-4 h-4 inline-flex items-center justify-center text-[10px] font-bold border ${
                        isActive ? 'border-[#006A4E] bg-[#006A4E] text-white animate-pulse' : 'border-neutral-400'
                      }`}
                    >
                      {formatNumber(s.stepNumber, isBn ? 'bn' : 'en')}
                    </span>
                  )}
                  <span>{s.titleBn}</span>
                  {isActive && <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#006A4E] animate-ping" />}
                </div>
                <span className="font-mono text-[11px] text-neutral-500">
                  {formatNumber(s.fieldCount, isBn ? 'bn' : 'en')}টি
                </span>
              </div>
            </li>
          )
        })}

        {/* Two "আপনার কাজ" items */}
        <li
          className={`border px-2.5 py-2 text-xs flex items-center justify-between ${
            isCaptchaTurn ? 'border-[#C8102E] bg-[#FFF4F5] text-[#C8102E] font-bold ring-2 ring-[#C8102E]/25' : 'border-neutral-200 text-neutral-600'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {isCaptchaTurn && <Hand className="w-3.5 h-3.5 shrink-0" />}
            <span>{isBn ? 'আপনার কাজ: ক্যাপচা লিখুন' : 'Your turn: Solve CAPTCHA'}</span>
          </span>
        </li>
        <li
          className={`border px-2.5 py-2 text-xs flex items-center justify-between ${
            isSubmitTurn ? 'border-[#C8102E] bg-[#FFF4F5] text-[#C8102E] font-bold ring-2 ring-[#C8102E]/25' : 'border-neutral-200 text-neutral-600'
          }`}
        >
          <span className="flex items-center gap-1.5">
            {isSubmitTurn && <Hand className="w-3.5 h-3.5 shrink-0" />}
            <span>{isBn ? 'আপনার কাজ: জমা দিন' : 'Your turn: Final Submit'}</span>
          </span>
        </li>
      </ol>
    </div>
  )
}

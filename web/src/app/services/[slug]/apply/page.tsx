'use client'

import { use, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, ExternalLink, Puzzle, ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/lib/language-context'
import { formatNumber } from '@/lib/utils'
import { createFillSession, fetchFillPlan } from '@/lib/api'
import { sendStartFillToExtension, useDishariExtension } from '@/lib/extension-bridge'
import {
  getEmbedPortalConfig,
  isEmbedPortalEnabled,
  isValidSameOriginMessage,
  selectEmbeddedPanelView,
  type EmbeddedMode,
  type EmbeddedRunState,
} from '@/lib/embed-portal'
import DocketCopyPanel from '@/components/services/DocketCopyPanel'
import AnimatedRunStepper from '@/components/services/AnimatedRunStepper'
import type { FillPlan } from '@/types'

function getLoggedInUserId(): number {
  if (typeof window === 'undefined') return 1
  try {
    const raw = localStorage.getItem('dishari_user')
    if (!raw) return 1
    const parsed = JSON.parse(raw)
    return Number(parsed?.id) > 0 ? Number(parsed.id) : 1
  } catch {
    return 1
  }
}

export default function EmbeddedPortalApplyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = use(params)
  const searchParams = useSearchParams()
  const { lang } = useLanguage()
  const isBn = lang === 'bn'
  const extension = useDishariExtension()

  const enabled = isEmbedPortalEnabled()
  const portalConfig = getEmbedPortalConfig(slug)

  const [plan, setPlan] = useState<FillPlan | null>(null)
  const [runState, setRunState] = useState<EmbeddedRunState | null>(null)
  const [startedEmbedded, setStartedEmbedded] = useState(false)
  const [runnerReady, setRunnerReady] = useState(false)
  const [embeddedMode, setEmbeddedMode] = useState<EmbeddedMode>('detecting')
  const [sessionInfo, setSessionInfo] = useState<{ taskId: string; fillToken: string } | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const view = useMemo(() => selectEmbeddedPanelView(runState), [runState])

  // Determine allowlisted iframe src (never from arbitrary query params)
  const useMock = searchParams.get('mock') === '1'
  const frameParam = searchParams.get('frame')
  const iframeSrc = useMemo(() => {
    if (!portalConfig) return ''
    if (useMock) {
      if (frameParam === 'blocked') return '/api/mock-bdris-blocked'
      if (frameParam === 'ok') return `${portalConfig.mockUrl}?frame=ok`
      return portalConfig.mockUrl
    }
    return portalConfig.liveUrl
  }, [portalConfig, useMock, frameParam])

  useEffect(() => {
    if (!enabled || !portalConfig) return
    let overrides: Record<string, string> = {}
    try {
      const saved = sessionStorage.getItem('dishari_preflight_overrides')
      if (saved) overrides = JSON.parse(saved)
    } catch {
      // ignore
    }
    fetchFillPlan(slug, getLoggedInUserId(), overrides)
      .then((res) => setPlan(res))
      .catch(() => {})
  }, [enabled, portalConfig, slug])

  // Listen for bridge relays (origin & source verified)
  useEffect(() => {
    if (!enabled || !portalConfig) return
    const onMessage = (event: MessageEvent) => {
      if (!isValidSameOriginMessage(event, window.location.origin, window)) return
      const data = event.data as { type?: string; state?: EmbeddedRunState } | null
      if (!data || typeof data.type !== 'string') return

      if (data.type === 'DISHARI_RUNNER_READY') {
        setRunnerReady(true)
        setEmbeddedMode('embedded')
      } else if (data.type === 'DISHARI_STATE_UPDATED' && data.state) {
        setRunState(data.state)
        if (data.state.status === 'filling' || data.state.status?.startsWith('waiting_') || data.state.status === 'needs_review') {
          setRunnerReady(true)
          setEmbeddedMode('embedded')
        }
      } else if (data.type === 'DISHARI_SCROLL_IFRAME') {
        iframeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [enabled, portalConfig])

  // Mode A: start embedded run automatically when extension & plan are ready
  useEffect(() => {
    if (!enabled || !portalConfig || !extension.connected || !plan || startedEmbedded) return
    setStartedEmbedded(true)

    ;(async () => {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
        const session = await createFillSession({
          userId: getLoggedInUserId(),
          serviceSlug: slug,
          serviceNameBn: portalConfig.titleBn,
          serviceNameEn: portalConfig.titleEn,
          officialPortalUrl: portalConfig.liveUrl,
          planSnapshot: { coverage: plan.coverage },
        })
        setSessionInfo({ taskId: session.taskId, fillToken: session.fillToken })
        await sendStartFillToExtension({
          serviceSlug: slug,
          taskId: session.taskId,
          fillToken: session.fillToken,
          apiBaseUrl: apiBase,
          mode: 'embedded',
          plan: {
            values: plan.values,
            files: plan.files.map((f) => ({
              key: f.key,
              url: f.signedUrl,
              fileName: f.fileName,
              mimeType: f.mimeType,
            })),
          },
        })
      } catch {
        setEmbeddedMode('fallback_prompt')
      }
    })()
  }, [enabled, portalConfig, extension.connected, plan, startedEmbedded, slug])

  // 8s timeout waiting for RUNNER_READY inside iframe -> automatically restart in tab mode
  useEffect(() => {
    if (!startedEmbedded || runnerReady || embeddedMode === 'tab_handoff') return
    const timer = window.setTimeout(() => {
      handleOpenInTabWithProgress().catch(() => {
        setEmbeddedMode('fallback_prompt')
      })
    }, 8000)
    return () => window.clearTimeout(timer)
  }, [startedEmbedded, runnerReady, embeddedMode])

  // 25s stall detector on the same step in embedded mode -> automatically hand off to tab mode
  const lastProgressSignature = `${runState?.currentStepIndex ?? 0}:${runState?.filledCount ?? 0}`
  useEffect(() => {
    if (embeddedMode !== 'embedded' || runState?.status !== 'filling') return
    const timer = window.setTimeout(() => {
      handleOpenInTabWithProgress().catch(() => {})
    }, 25000)
    return () => window.clearTimeout(timer)
  }, [embeddedMode, runState?.status, lastProgressSignature])

  const handleOpenInTabWithProgress = async () => {
    if (!portalConfig || !plan) return
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
    let creds = sessionInfo
    if (!creds) {
      const session = await createFillSession({
        userId: getLoggedInUserId(),
        serviceSlug: slug,
        serviceNameBn: portalConfig.titleBn,
        serviceNameEn: portalConfig.titleEn,
        officialPortalUrl: portalConfig.liveUrl,
        planSnapshot: { coverage: plan.coverage },
      })
      creds = { taskId: session.taskId, fillToken: session.fillToken }
      setSessionInfo(creds)
    }
    setEmbeddedMode('tab_handoff')
    await sendStartFillToExtension({
      serviceSlug: slug,
      taskId: creds.taskId,
      fillToken: creds.fillToken,
      apiBaseUrl: apiBase,
      mode: 'tab',
      preserveProgress: true,
      plan: {
        values: plan.values,
        files: plan.files.map((f) => ({
          key: f.key,
          url: f.signedUrl,
          fileName: f.fileName,
          mimeType: f.mimeType,
        })),
      },
    })
  }

  if (!enabled || !portalConfig) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-white border border-neutral-300 p-6 space-y-4">
          <h1 className="text-xl font-bold text-[#1A1A1A]">
            {isBn ? 'এমবেডেড পোর্টাল মোড সক্রিয় নয়' : 'Embedded portal mode is not enabled'}
          </h1>
          <p className="text-sm text-[#4D4D4D]">
            {isBn
              ? 'আপনি সেবার মূল পাতা থেকে সরকারি পোর্টালে অটো-ফিল শুরু করতে পারেন।'
              : 'You can start autofill from the service detail page.'}
          </p>
          <Link
            href={`/services/${slug}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#006A4E] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBn ? 'সেবার পাতায় ফিরে যান' : 'Back to service'}</span>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F2F2F2]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Link
            href={`/services/${slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBn ? 'সেবার বিবরণে ফিরে যান' : 'Back to service'}</span>
          </Link>
          <h1 className="text-base sm:text-lg font-bold text-[#1A1A1A] truncate">
            {isBn ? portalConfig.titleBn : portalConfig.titleEn}
          </h1>
        </div>

        {/* Mobile: iframe on top, panel below. Desktop: left 360px panel, right full-height iframe */}
        <div className="flex flex-col-reverse lg:flex-row gap-4 items-start">
          {/* Left Panel (360px on desktop) */}
          <aside className="w-full lg:w-[360px] shrink-0 space-y-3">
            {/* Status & Progress Card */}
            <div className="bg-white border border-[#767676] p-4 space-y-3">
              <div className="w-full h-1 bg-[#D4D4D4]" role="progressbar" aria-valuenow={view.progressPercent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-1 bg-[#006A4E] transition-all" style={{ width: `${view.progressPercent}%` }} />
              </div>

              <p className="text-xs text-[#4D4D4D]">
                {extension.connected
                  ? isBn
                    ? `ধাপ ${formatNumber(view.stepIndex || 1, 'bn')}/${formatNumber(view.totalSteps, 'bn')} · ${view.stepLabelBn}`
                    : `Step ${view.stepIndex || 1}/${view.totalSteps}`
                  : isBn
                    ? 'কপি-সহায়িকা মোড (এক্সটেনশন ছাড়াই)'
                    : 'Copy-assist mode (without extension)'}
              </p>

              <div className="flex items-center gap-3">
                <img src="/mascot/jonobondhu_head.svg" alt="" className="w-12 h-12 shrink-0" />
                <p className="text-base text-[#1A1A1A] leading-snug">
                  {extension.connected
                    ? view.lastActionBn
                    : isBn
                      ? 'এক্সটেনশন ছাড়াই নিচের তথ্য কপি করে ডানদিকের ফর্মে বসাতে পারেন।'
                      : 'Copy fields below and paste them into the form.'}
                </p>
              </div>

              {extension.connected && (
                <p className="text-xs text-[#4D4D4D]">
                  {formatNumber(view.filledCount, 'bn')}টি পূরণ · {formatNumber(view.unfilledCount, 'bn')}টি আপনার
                </p>
              )}

              {extension.connected && <AnimatedRunStepper view={view} isBn={isBn} />}

              {extension.connected && embeddedMode === 'fallback_prompt' && (
                <div className="border-2 border-[#C8102E] bg-[#FFF4CE] p-3 space-y-2 text-sm text-[#6B4A00]" role="alert">
                  <p>{isBn ? 'এখানে ফর্ম খুলছে না। নতুন ট্যাবে খুলুন।' : 'Form is not opening here. Open in a new tab.'}</p>
                  <button
                    type="button"
                    onClick={handleOpenInTabWithProgress}
                    className="w-full min-h-[40px] px-3 py-2 bg-[#006A4E] hover:bg-[#004D38] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isBn ? 'নতুন ট্যাবে খুলুন' : 'Open in new tab'}
                  </button>
                </div>
              )}

              {extension.connected && embeddedMode === 'tab_handoff' && (
                <div className="border border-[#006A4E] bg-[#F0FAF5] p-3 text-xs text-[#1A1A1A]">
                  {isBn ? 'নতুন ট্যাবে আগের ধাপ থেকে অটো-ফিল চালু হয়েছে।' : 'Autofill resumed in a new tab.'}
                </div>
              )}

              {view.screen === 'needs_you' && view.needsYouMessageBn && (
                <div className="border-2 border-[#C8102E] bg-white p-3 space-y-2 text-sm text-[#1A1A1A]" role="alert">
                  <p>{view.needsYouMessageBn}</p>
                  {(view.needsYouKind === 'payment' || view.needsYouKind === 'captcha' || view.needsYouKind === 'otp') && (
                    <button
                      type="button"
                      onClick={handleOpenInTabWithProgress}
                      className="w-full min-h-[38px] px-3 py-1.5 border border-[#006A4E] bg-white hover:bg-[#F0FAF5] text-[#006A4E] text-xs font-semibold cursor-pointer"
                    >
                      {isBn ? 'এই ধাপটি নতুন ট্যাবে সম্পন্ন করুন' : 'Complete this step in a new tab'}
                    </button>
                  )}
                  {view.needsYouKind === 'choice' && view.candidates.length > 0 && view.fieldFrom && (
                    <div className="flex flex-col gap-1.5">
                      {view.candidates.map((cand) => (
                        <button
                          key={cand}
                          type="button"
                          onClick={() =>
                            window.postMessage(
                              { type: 'DISHARI_RESOLVE_CHOICE', payload: { fieldFrom: view.fieldFrom, choice: cand } },
                              window.location.origin
                            )
                          }
                          className="w-full min-h-[38px] px-3 py-1.5 bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                        >
                          {cand}
                        </button>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => window.postMessage({ type: 'DISHARI_RESUME_RUN' }, window.location.origin)}
                    className="w-full min-h-[38px] px-3 py-1.5 bg-[#006A4E] text-white text-xs font-semibold cursor-pointer"
                  >
                    {isBn ? 'চালিয়ে যান' : 'Continue'}
                  </button>
                </div>
              )}

              {view.screen === 'review' && plan?.suggested && plan.suggested.length > 0 && (
                <div className="p-3 bg-[#FFF4CE] border border-[#767676] space-y-1">
                  <div className="text-xs font-bold text-[#6B4A00]">
                    {isBn ? 'AI প্রস্তাবিত — অনুগ্রহ করে যাচাই করুন' : 'AI-suggested, please check'}
                  </div>
                  <ul className="text-xs text-[#6B4A00] list-disc pl-4 space-y-0.5">
                    {plan.suggested.map((s) => (
                      <li key={s.field}>
                        {isBn ? s.labelBn : s.labelEn}: <strong>{s.value}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {view.screen === 'done' && view.trackingNumber && (
                <div className="p-3 bg-[#F2F2F2] border border-[#767676] text-center space-y-1">
                  <div className="text-xs text-[#4D4D4D]">{isBn ? 'ট্র্যাকিং নম্বর' : 'Tracking Number'}</div>
                  <div className="text-lg font-bold text-[#1A1A1A]">{view.trackingNumber}</div>
                </div>
              )}

              {extension.connected && (view.screen === 'running' || view.screen === 'needs_you' || view.screen === 'review') && (
                <button
                  type="button"
                  onClick={() => window.postMessage({ type: 'DISHARI_STOP_RUN' }, window.location.origin)}
                  className="w-full min-h-[40px] px-3 py-2 border border-[#767676] bg-white hover:bg-[#F2F2F2] text-sm text-[#1A1A1A] cursor-pointer"
                >
                  {isBn ? 'থামান' : 'Stop'}
                </button>
              )}
            </div>

            {/* Mode B: Extension absent -> Install card + Docket copy buttons */}
            {!extension.connected ? (
              <>
                <div className="bg-[#FFF4CE] border border-[#767676] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#6B4A00]">
                    <Puzzle className="w-4 h-4 shrink-0" />
                    <span>{isBn ? 'স্বয়ংক্রিয় পূরণের জন্য এক্সটেনশন ইনস্টল করুন' : 'Install extension for auto-fill'}</span>
                  </div>
                  <p className="text-xs text-[#6B4A00]">
                    {isBn
                      ? 'Dishari Autofill এক্সটেনশন থাকলে সব ঘর এক ক্লিকেই পূরণ হবে। এখন কপি করে পূরণ করতে পারেন।'
                      : 'With Dishari Autofill extension, fields fill automatically. You can copy and paste below.'}
                  </p>
                </div>
                <DocketCopyPanel plan={plan} lang={lang} />
              </>
            ) : (
              <details className="bg-white border border-[#767676] p-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#1A1A1A] min-h-[36px] flex items-center">
                  {isBn ? 'আপনার তথ্য (ডকেট)' : 'Your Information (Docket)'}
                </summary>
                <div className="mt-3">
                  <DocketCopyPanel plan={plan} lang={lang} />
                </div>
              </details>
            )}
          </aside>

          {/* Right Column: Transparency bar + Direct Government Iframe */}
          <section className="flex-1 min-w-0 w-full space-y-2">
            {/* Transparency Bar (always visible) */}
            <div className="bg-white border border-[#767676] p-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#1A1A1A]">
                  <ShieldCheck className="w-4 h-4 text-[#006A4E] shrink-0" />
                  <span>
                    আপনি এখন সরকারি সাইট {portalConfig.portalHost} দেখছেন। এটি দিশারীর অংশ নয়।
                  </span>
                </div>
                <a
                  href={portalConfig.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#006A4E] text-[#006A4E] hover:bg-[#006A4E] hover:text-white text-xs font-semibold transition-colors"
                >
                  <span>নতুন ট্যাবে খুলুন</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="text-xs text-[#4D4D4D] break-all font-mono">{iframeSrc}</div>
              <p className="text-xs text-[#4D4D4D]">
                দিশারী ওয়েবসাইট এই ফর্মের ভেতরে আপনি যা লিখছেন তা পড়তে পারে না।
              </p>
            </div>

            {/* Direct Iframe or Mission-Control Tab Handoff View */}
            {embeddedMode === 'tab_handoff' ? (
              <div className="bg-white border border-[#767676] p-8 text-center space-y-4 min-h-[360px] flex flex-col items-center justify-center">
                <div className="text-lg font-bold text-[#1A1A1A]">
                  {isBn ? 'ফর্মটি নতুন ট্যাবে চলছে' : 'Form is running in a new tab'}
                </div>
                <p className="text-sm text-[#4D4D4D] max-w-md">
                  {isBn
                    ? 'নিরাপত্তা বা ফ্রেম ব্লকের কারণে সরকারি পোর্টালটি আলাদা ট্যাবে খোলা হয়েছে। এখানে লাইভ অগ্রগতি দেখতে পাবেন।'
                    : 'The government portal opened in a separate tab. Live progress is tracked here.'}
                </p>
                <a
                  href={useMock ? portalConfig.mockUrl : portalConfig.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#006A4E] text-white text-sm font-bold"
                >
                  <span>{isBn ? 'ট্যাবে যান' : 'Go to Tab'}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div className="bg-white border border-[#767676] w-full">
                <iframe
                  ref={iframeRef}
                  src={iframeSrc}
                  title={isBn ? portalConfig.titleBn : portalConfig.titleEn}
                  className="w-full min-h-[680px] h-[calc(100vh-210px)] border-0 bg-white"
                />
              </div>
            )}

            <div className="text-xs text-[#4D4D4D] flex items-center justify-end">
              <a
                href={portalConfig.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#006A4E] hover:underline inline-flex items-center gap-1"
              >
                <span>ফর্ম দেখা যাচ্ছে না? নতুন ট্যাবে খুলুন</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

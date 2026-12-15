const OVERLAY_HOST_ID = 'dishari-narration-overlay-host'

let shadowRootRef: ShadowRoot | null = null

export interface OverlayState {
  stepIndex: number
  totalSteps: number
  stepLabelBn: string
  sentenceBn: string
  needsYouBn?: string | null
}

function ensureOverlay(): ShadowRoot {
  if (shadowRootRef && document.getElementById(OVERLAY_HOST_ID)) {
    return shadowRootRef
  }
  const host = document.createElement('div')
  host.id = OVERLAY_HOST_ID
  host.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483646;pointer-events:none;'
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
      .card {
        width: 320px;
        background: #ffffff;
        border: 2px solid #006A4E;
        box-shadow: 0 8px 24px rgba(0,0,0,0.16);
        font-family: 'Kalpurush', system-ui, -apple-system, sans-serif;
        color: #111827;
        padding: 12px 14px;
        pointer-events: auto;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11px;
        font-weight: 700;
        color: #006A4E;
        border-bottom: 1px solid #e5e7eb;
        padding-bottom: 6px;
        margin-bottom: 8px;
      }
      .dots { display: flex; gap: 4px; }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: #d1d5db; }
      .dot.done { background: #006A4E; }
      .dot.active { background: #006A4E; box-shadow: 0 0 0 3px rgba(0,106,78,0.25); }
      .sentence { font-size: 14px; font-weight: 600; line-height: 1.45; margin: 0; }
      .needs {
        margin-top: 8px;
        padding: 8px 10px;
        background: #fef2f2;
        border: 1.5px solid #C8102E;
        color: #991b1b;
        font-size: 12px;
        font-weight: 700;
      }
    </style>
    <div class="card" role="status" aria-live="polite">
      <div class="top">
        <span id="d-step">দিশারী সহকারী</span>
        <div class="dots" id="d-dots"></div>
      </div>
      <p class="sentence" id="d-sentence">প্রস্তুত হচ্ছে…</p>
      <div class="needs" id="d-needs" style="display:none"></div>
    </div>
  `
  document.documentElement.appendChild(host)
  shadowRootRef = shadow
  return shadow
}

export function updateOverlay(state: OverlayState): void {
  const shadow = ensureOverlay()
  const stepEl = shadow.getElementById('d-step')
  const dotsEl = shadow.getElementById('d-dots')
  const sentenceEl = shadow.getElementById('d-sentence')
  const needsEl = shadow.getElementById('d-needs')

  if (stepEl) {
    stepEl.textContent = `ধাপ ${state.stepIndex || 1}/${state.totalSteps || 1} · ${state.stepLabelBn}`
  }
  if (dotsEl) {
    const total = Math.max(1, state.totalSteps || 1)
    dotsEl.innerHTML = Array.from({ length: total })
      .map((_, i) => {
        const idx = i + 1
        const cls = idx < state.stepIndex ? 'dot done' : idx === state.stepIndex ? 'dot active' : 'dot'
        return `<span class="${cls}"></span>`
      })
      .join('')
  }
  if (sentenceEl) {
    sentenceEl.textContent = state.sentenceBn
  }
  if (needsEl) {
    if (state.needsYouBn) {
      needsEl.style.display = 'block'
      needsEl.textContent = `আপনার কাজ: ${state.needsYouBn}`
    } else {
      needsEl.style.display = 'none'
    }
  }
}

export function removeOverlay(): void {
  document.getElementById(OVERLAY_HOST_ID)?.remove()
  shadowRootRef = null
}

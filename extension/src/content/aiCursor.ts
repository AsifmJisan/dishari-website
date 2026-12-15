const CURSOR_HOST_ID = 'dishari-ai-cursor-host'

let cursorShadow: ShadowRoot | null = null

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function ensureCursor(): ShadowRoot {
  if (cursorShadow && document.getElementById(CURSOR_HOST_ID)) {
    return cursorShadow
  }
  const host = document.createElement('div')
  host.id = CURSOR_HOST_ID
  host.style.cssText = 'position:fixed;top:0;left:0;z-index:2147483647;pointer-events:none;'
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
      .wrap {
        position: fixed;
        top: 0;
        left: 0;
        transform: translate3d(-999px, -999px, 0);
        transition: transform 400ms cubic-bezier(0.22, 1, 0.36, 1);
        display: flex;
        align-items: center;
        gap: 6px;
        pointer-events: none;
      }
      .dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        background: #006A4E;
        border: 2px solid #ffffff;
        box-shadow: 0 2px 8px rgba(0,106,78,0.45);
      }
      .lbl {
        background: #006A4E;
        color: #ffffff;
        font-family: 'Kalpurush', system-ui, sans-serif;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,0.2);
      }
      @media (prefers-reduced-motion: reduce) {
        .wrap { transition: none; }
      }
    </style>
    <div class="wrap" id="c-wrap">
      <div class="dot"></div>
      <div class="lbl" id="c-lbl">আমি লিখছি…</div>
    </div>
  `
  document.documentElement.appendChild(host)
  cursorShadow = shadow
  return shadow
}

export async function glideCursorTo(el: Element, labelBn: string, instant: boolean): Promise<void> {
  if (!(el instanceof HTMLElement)) return
  const shadow = ensureCursor()
  const wrap = shadow.getElementById('c-wrap')
  const lbl = shadow.getElementById('c-lbl')
  if (lbl) lbl.textContent = `আমি লিখছি: ${labelBn}`

  const rect = el.getBoundingClientRect()
  const x = Math.max(8, Math.min(window.innerWidth - 180, rect.left + 10))
  const y = Math.max(8, Math.min(window.innerHeight - 32, rect.top - 10))
  if (wrap) {
    wrap.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`
  }
  if (!instant && !prefersReducedMotion()) {
    await new Promise((r) => setTimeout(r, 180))
  }
}

export async function typeDemoText(
  el: HTMLInputElement | HTMLTextAreaElement,
  value: string,
  charDelayMs = 18
): Promise<void> {
  el.focus()
  el.value = ''
  for (let i = 0; i < value.length; i++) {
    el.value = value.slice(0, i + 1)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, charDelayMs))
  }
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

export function removeAiCursor(): void {
  document.getElementById(CURSOR_HOST_ID)?.remove()
  cursorShadow = null
}

import type { RuntimeMessage, StartFillPayload } from '../types/messages'

const EXTENSION_VERSION = '0.1.0'

function announceReady() {
  window.postMessage(
    { type: 'DISHARI_EXTENSION_READY', version: EXTENSION_VERSION },
    window.location.origin
  )
}

// Announce on load
announceReady()

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window) return
  if (event.origin !== window.location.origin) return
  const data = event.data as { type?: string; payload?: StartFillPayload } | null
  if (!data || typeof data.type !== 'string') return

  if (data.type === 'DISHARI_PING_EXTENSION') {
    announceReady()
    return
  }

  if (data.type === 'DISHARI_START_FILL' && data.payload) {
    const { serviceSlug, taskId, fillToken } = data.payload
    if (!serviceSlug || !taskId || !fillToken) {
      window.postMessage(
        { type: 'DISHARI_FILL_ACK', ok: false, error: 'Missing fill payload fields' },
        window.location.origin
      )
      return
    }

    const msg: RuntimeMessage = {
      type: 'START_FILL',
      payload: { serviceSlug, taskId, fillToken },
    }

    chrome.runtime.sendMessage(msg, (response) => {
      if (chrome.runtime.lastError) {
        window.postMessage(
          { type: 'DISHARI_FILL_ACK', ok: false, error: chrome.runtime.lastError.message },
          window.location.origin
        )
        return
      }
      window.postMessage(
        { type: 'DISHARI_FILL_ACK', ok: Boolean(response?.ok), taskId },
        window.location.origin
      )
    })
  }
})

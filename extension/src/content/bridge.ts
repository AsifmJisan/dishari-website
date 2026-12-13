import type { RuntimeMessage } from '../types/messages'
import { validateStartFillPayload } from '../lib/security'

function getExtensionVersion(): string {
  try {
    return chrome.runtime.getManifest().version || '0.2.0'
  } catch {
    return '0.2.0'
  }
}

function announceReady() {
  window.postMessage(
    { type: 'DISHARI_EXTENSION_READY', version: getExtensionVersion() },
    window.location.origin
  )
}

// Announce on load
announceReady()

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window) return
  if (event.origin !== window.location.origin) return
  const data = event.data as { type?: string; payload?: unknown } | null
  if (!data || typeof data.type !== 'string') return

  if (data.type === 'DISHARI_PING_EXTENSION') {
    announceReady()
    return
  }

  if (data.type === 'DISHARI_START_FILL') {
    const validated = validateStartFillPayload(data.payload)
    if (!validated.ok) {
      const taskId =
        data.payload && typeof data.payload === 'object' && 'taskId' in data.payload
          ? String((data.payload as { taskId?: unknown }).taskId || '')
          : undefined
      window.postMessage(
        { type: 'DISHARI_FILL_ACK', ok: false, taskId, error: validated.error },
        window.location.origin
      )
      return
    }

    const msg: RuntimeMessage = {
      type: 'START_FILL',
      payload: validated.payload,
    }

    chrome.runtime.sendMessage(msg, (response) => {
      if (chrome.runtime.lastError) {
        window.postMessage(
          {
            type: 'DISHARI_FILL_ACK',
            ok: false,
            taskId: validated.payload.taskId,
            error: chrome.runtime.lastError.message,
          },
          window.location.origin
        )
        return
      }
      window.postMessage(
        {
          type: 'DISHARI_FILL_ACK',
          ok: Boolean(response?.ok),
          taskId: validated.payload.taskId,
          error: response?.error,
        },
        window.location.origin
      )
    })
  }
})

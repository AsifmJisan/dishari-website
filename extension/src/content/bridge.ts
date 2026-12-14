import type { RunState, RuntimeMessage } from '../types/messages'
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

function sanitizeStateForWeb(state: RunState): RunState {
  return {
    ...state,
    needsYou: state.needsYou
      ? {
          kind: state.needsYou.kind,
          messageBn: state.needsYou.messageBn,
          fieldFrom: state.needsYou.fieldFrom,
          candidates: state.needsYou.candidates,
        }
      : null,
  }
}

// Announce on load
announceReady()

chrome.runtime.onMessage.addListener((msg: RuntimeMessage) => {
  if (msg.type === 'STATE_UPDATED') {
    window.postMessage(
      { type: 'DISHARI_STATE_UPDATED', state: sanitizeStateForWeb(msg.state) },
      window.location.origin
    )
  } else if (msg.type === 'RUNNER_READY' && msg.embedded) {
    window.postMessage(
      { type: 'DISHARI_RUNNER_READY', embedded: true, frameId: msg.frameId ?? 0 },
      window.location.origin
    )
  } else if (msg.type === 'SCROLL_IFRAME_INTO_VIEW') {
    window.postMessage({ type: 'DISHARI_SCROLL_IFRAME' }, window.location.origin)
  }
})

window.addEventListener('message', (event: MessageEvent) => {
  if (event.source !== window) return
  if (event.origin !== window.location.origin) return
  const data = event.data as { type?: string; payload?: any } | null
  if (!data || typeof data.type !== 'string') return

  if (data.type === 'DISHARI_PING_EXTENSION') {
    announceReady()
    return
  }

  if (data.type === 'DISHARI_STOP_RUN') {
    chrome.runtime.sendMessage({ type: 'STOP_RUN' } satisfies RuntimeMessage).catch(() => {})
    return
  }

  if (data.type === 'DISHARI_RESUME_RUN') {
    chrome.runtime.sendMessage({ type: 'RESUME_RUN' } satisfies RuntimeMessage).catch(() => {})
    return
  }

  if (data.type === 'DISHARI_RESOLVE_CHOICE' && data.payload?.fieldFrom && data.payload?.choice) {
    chrome.runtime
      .sendMessage({
        type: 'RESOLVE_CHOICE',
        fieldFrom: String(data.payload.fieldFrom),
        choice: String(data.payload.choice),
      } satisfies RuntimeMessage)
      .catch(() => {})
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

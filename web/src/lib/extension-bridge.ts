'use client'

import { useEffect, useState } from 'react'

export interface ExtensionHandshakeState {
  connected: boolean
  version: string | null
}

export function useDishariExtension(): ExtensionHandshakeState {
  const [state, setState] = useState<ExtensionHandshakeState>({
    connected: false,
    version: null,
  })

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window) return
      if (event.origin !== window.location.origin) return
      const data = event.data as { type?: string; version?: string } | null
      if (data?.type === 'DISHARI_EXTENSION_READY') {
        setState({ connected: true, version: data.version || '0.1.0' })
      }
    }

    window.addEventListener('message', onMessage)
    // Ping in case bridge.ts loaded before React hydrated
    window.postMessage({ type: 'DISHARI_PING_EXTENSION' }, window.location.origin)

    return () => window.removeEventListener('message', onMessage)
  }, [])

  return state
}

export function sendStartFillToExtension(payload: {
  serviceSlug: string
  taskId: string
  fillToken: string
  apiBaseUrl?: string
  mode?: 'embedded' | 'tab'
  preserveProgress?: boolean
  plan?: {
    values: Record<string, unknown>
    selected?: string[]
    files: Array<{ key: string; url: string; fileName?: string; mimeType?: string }>
  }
}): Promise<{ ok: boolean; error?: string }> {
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => {
      window.removeEventListener('message', onAck)
      resolve({ ok: false, error: 'Extension did not respond in time' })
    }, 3000)

    const onAck = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return
      const data = event.data as { type?: string; taskId?: string; ok?: boolean; error?: string } | null
      if (data?.type === 'DISHARI_FILL_ACK' && (!data.taskId || data.taskId === payload.taskId)) {
        window.clearTimeout(timeout)
        window.removeEventListener('message', onAck)
        resolve({ ok: Boolean(data.ok), error: data.error })
      }
    }

    window.addEventListener('message', onAck)
    window.postMessage({ type: 'DISHARI_START_FILL', payload }, window.location.origin)
  })
}

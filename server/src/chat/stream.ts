import type express from 'express'
import type { ChatHandlerResult } from './handler.js'

function writeSseEvent(res: express.Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

export async function streamChatResultAsSse(
  req: express.Request,
  res: express.Response,
  result: ChatHandlerResult
): Promise<void> {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
  res.setHeader('Cache-Control', 'no-cache, no-transform')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders?.()

  let closed = false
  req.on('close', () => {
    closed = true
  })

  // Stream reply in small word/space chunks so UI renders smoothly
  const tokens = result.reply.match(/\S+\s*/g) || [result.reply]
  const chunkSize = 3
  for (let i = 0; i < tokens.length; i += chunkSize) {
    if (closed) return
    const delta = tokens.slice(i, i + chunkSize).join('')
    writeSseEvent(res, 'delta', { delta })
    await new Promise((r) => setTimeout(r, 18))
  }

  if (closed) return
  writeSseEvent(res, 'done', {
    reply: result.reply,
    ...(result.navCard ? { navCard: result.navCard } : {}),
    ...(result.actions?.length ? { actions: result.actions } : {}),
    source: result.source,
  })
  res.end()
}

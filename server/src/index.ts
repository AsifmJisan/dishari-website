import 'dotenv/config'
import { pool } from './db.js'
import { initDatabase } from './schema.js'
import { loadAndValidateConfig } from './config/env.js'
import { createApp } from './app.js'

async function startServer() {
  const config = loadAndValidateConfig()
  await initDatabase()

  const app = createApp(pool, { config })
  const server = app.listen(config.port, () => {
    console.log(`🚀 Dishari Backend running on http://localhost:${config.port}`)
  })

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}; shutting down gracefully...`)
    server.close(async () => {
      try {
        await pool.end()
      } finally {
        process.exit(0)
      }
    })
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'))
  process.on('SIGINT', () => shutdown('SIGINT'))
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err instanceof Error ? err.message : 'Unknown error')
  process.exit(1)
})

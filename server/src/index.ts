import dotenv from 'dotenv'
import { pool } from './db.js'
import { initDatabase } from './schema.js'
import { createApp } from './app.js'
import { loadAndValidateConfig } from './config/env.js'

dotenv.config()

async function startServer() {
  const config = loadAndValidateConfig()
  await initDatabase()
  const app = createApp(pool, { config })
  app.listen(config.port, () => {
    console.log(`🚀 Dishari Backend running on http://localhost:${config.port}`)
  })
}

startServer().catch((err) => {
  console.error('❌ Failed to start Dishari Backend:', err)
  process.exit(1)
})

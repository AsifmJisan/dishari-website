import fs from 'fs'
import pg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Pool } = pg

const databaseUrl = process.env.DATABASE_URL?.trim()
const isProduction =
  process.env.NODE_ENV === 'production' ||
  Boolean(databaseUrl && !databaseUrl.includes('localhost') && !databaseUrl.includes('127.0.0.1'))

function buildSslConfig(): pg.PoolConfig['ssl'] {
  if (!isProduction) return undefined
  const caPath = process.env.PGSSLROOTCERT?.trim()
  if (caPath && fs.existsSync(caPath)) {
    return {
      rejectUnauthorized: true,
      ca: fs.readFileSync(caPath, 'utf8'),
    }
  }
  return { rejectUnauthorized: true }
}

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: buildSslConfig(),
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 30_000,
})

import dotenv from 'dotenv'
import { pool } from './db.js'
import { migrateLegacyPasswords, type PasswordMigrationMode } from './auth/migration.js'

dotenv.config()

function parseMode(argv: string[]): PasswordMigrationMode {
  const arg = argv.find((a) => a.startsWith('--mode='))
  const value = arg ? arg.slice('--mode='.length) : 'force-reset'
  if (value !== 'force-reset' && value !== 'hash-in-place') {
    throw new Error(`Invalid migration mode "${value}". Use --mode=force-reset or --mode=hash-in-place.`)
  }
  return value
}

async function run() {
  const mode = parseMode(process.argv.slice(2))
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(`
      ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_reset_required BOOLEAN NOT NULL DEFAULT FALSE;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_migrated_at TIMESTAMP WITH TIME ZONE;
    `)
    const summary = await migrateLegacyPasswords(client, { mode })
    await client.query('COMMIT')
    console.log(
      `Password migration (${summary.mode}) complete: scanned=${summary.scanned}, alreadyHashed=${summary.alreadyHashed}, migratedToHash=${summary.migratedToHash}, forcedReset=${summary.forcedReset}`
    )
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Password migration failed:', err instanceof Error ? err.message : 'Unknown error')
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

run()

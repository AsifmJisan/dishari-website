import { hashPassword, isPasswordHash, validatePasswordStrength } from './password.js'

export interface DbQueryable {
  query: (text: string, params?: any[]) => Promise<{ rows: any[]; rowCount?: number | null }>
}

export type PasswordMigrationMode = 'force-reset' | 'hash-in-place'

export interface PasswordMigrationResult {
  mode: PasswordMigrationMode
  scanned: number
  alreadyHashed: number
  migratedToHash: number
  forcedReset: number
}

/**
 * Controlled migration for legacy rows in `users.password_hash`.
 *
 * - `force-reset` (default): clears any non-hashed `password_hash` value to NULL
 *   and sets `password_reset_required = TRUE`, deleting the plaintext value immediately.
 * - `hash-in-place`: one-time controlled transition that hashes valid non-hashed
 *   passwords using bcrypt (cost 12) and overwrites `password_hash`, deleting the
 *   plaintext value. Rows with invalid/empty values are forced to reset instead.
 *
 * Never logs any password value or hash.
 */
export async function migrateLegacyPasswords(
  db: DbQueryable,
  options: { mode?: PasswordMigrationMode } = {}
): Promise<PasswordMigrationResult> {
  const mode: PasswordMigrationMode = options.mode ?? 'force-reset'
  const result: PasswordMigrationResult = {
    mode,
    scanned: 0,
    alreadyHashed: 0,
    migratedToHash: 0,
    forcedReset: 0,
  }

  const rowsRes = await db.query(
    'SELECT id, password_hash FROM users WHERE password_hash IS NOT NULL'
  )

  for (const row of rowsRes.rows) {
    result.scanned += 1
    const stored = row.password_hash

    if (isPasswordHash(stored)) {
      result.alreadyHashed += 1
      continue
    }

    if (mode === 'hash-in-place' && typeof stored === 'string') {
      const strength = validatePasswordStrength(stored)
      if (strength.valid) {
        const hashed = await hashPassword(stored)
        await db.query(
          `UPDATE users
           SET password_hash = $1,
               password_reset_required = FALSE,
               password_migrated_at = CURRENT_TIMESTAMP
           WHERE id = $2`,
          [hashed, row.id]
        )
        result.migratedToHash += 1
        continue
      }
    }

    await db.query(
      `UPDATE users
       SET password_hash = NULL,
           password_reset_required = TRUE,
           password_migrated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [row.id]
    )
    result.forcedReset += 1
  }

  return result
}

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import http from 'node:http'
import express from 'express'
import {
  BCRYPT_COST,
  getBcryptCost,
  hashPassword,
  isBcryptHash,
  verifyPassword,
} from '../auth/password.js'
import { migrateLegacyPasswords, type DbQueryable } from '../auth/migration.js'
import { createAuthRouter, createPasswordResetToken } from '../auth/routes.js'

interface UserRow {
  id: number
  full_name: string
  phone: string
  email: string | null
  password_hash: string | null
  password_reset_required: boolean
  password_migrated_at: string | null
  citizen_id: string
  created_at: string
}

interface ResetTokenRow {
  id: number
  user_id: number
  token_hash: string
  expires_at: string
  used_at: string | null
  created_at: string
}

class InMemoryAuthDb implements DbQueryable {
  users: UserRow[] = []
  resetTokens: ResetTokenRow[] = []
  private nextUserId = 1
  private nextTokenId = 1

  insertLegacyUser(data: {
    full_name: string
    phone: string
    email?: string | null
    legacy_password: string | null
  }): UserRow {
    const row: UserRow = {
      id: this.nextUserId++,
      full_name: data.full_name,
      phone: data.phone,
      email: data.email ?? null,
      password_hash: data.legacy_password,
      password_reset_required: false,
      password_migrated_at: null,
      citizen_id: `BD-USER-${100000 + this.nextUserId}`,
      created_at: new Date().toISOString(),
    }
    this.users.push(row)
    return row
  }

  dumpSerializedState(): string {
    return JSON.stringify({ users: this.users, resetTokens: this.resetTokens })
  }

  async query(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
    const sql = text.replace(/\s+/g, ' ').trim()

    if (sql.startsWith('INSERT INTO audit_logs')) {
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('INSERT INTO sessions')) {
      return { rows: [{ id: 1 }], rowCount: 1 }
    }

    if (sql.startsWith('UPDATE sessions SET revoked_at')) {
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND LOWER(email) = $2)')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || (email !== null && u.email?.toLowerCase() === email))
      return { rows: rows.map((u) => ({ id: u.id })), rowCount: rows.length }
    }

    if (sql.startsWith('INSERT INTO users (full_name, phone, email, password_hash, password_reset_required, citizen_id, role)')) {
      const [full_name, phone, email, password_hash, citizen_id] = params
      const row: UserRow = {
        id: this.nextUserId++,
        full_name,
        phone,
        email,
        password_hash,
        password_reset_required: false,
        password_migrated_at: null,
        citizen_id,
        created_at: new Date().toISOString(),
      }
      this.users.push(row)
      return {
        rows: [
          {
            id: row.id,
            full_name: row.full_name,
            phone: row.phone,
            email: row.email,
            citizen_id: row.citizen_id,
            role: 'citizen',
            created_at: row.created_at,
          },
        ],
        rowCount: 1,
      }
    }

    if (
      sql.startsWith(
        'SELECT id, full_name, phone, email, citizen_id, role, password_hash, password_reset_required FROM users WHERE phone = $1 OR LOWER(email) = $2'
      )
    ) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || u.email?.toLowerCase() === email)
      return { rows: rows.map((u) => ({ ...u, role: 'citizen' })), rowCount: rows.length }
    }

    if (sql.startsWith('SELECT id FROM users WHERE phone = $1 OR LOWER(email) = $2')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || u.email?.toLowerCase() === email)
      return { rows: rows.map((u) => ({ id: u.id })), rowCount: rows.length }
    }

    if (sql === 'SELECT id, password_hash FROM users WHERE password_hash IS NOT NULL') {
      const rows = this.users
        .filter((u) => u.password_hash !== null)
        .map((u) => ({ id: u.id, password_hash: u.password_hash }))
      return { rows, rowCount: rows.length }
    }

    if (sql.startsWith('UPDATE users SET password_hash = $1, password_reset_required = FALSE')) {
      const [newHash, id] = params
      const row = this.users.find((u) => u.id === id)
      if (!row) return { rows: [], rowCount: 0 }
      row.password_hash = newHash
      row.password_reset_required = false
      row.password_migrated_at = new Date().toISOString()
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('UPDATE users SET password_hash = NULL, password_reset_required = TRUE')) {
      const [id] = params
      const row = this.users.find((u) => u.id === id)
      if (!row) return { rows: [], rowCount: 0 }
      row.password_hash = null
      row.password_reset_required = true
      row.password_migrated_at = new Date().toISOString()
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('INSERT INTO password_reset_tokens')) {
      const [user_id, token_hash, expires_at] = params
      const row: ResetTokenRow = {
        id: this.nextTokenId++,
        user_id,
        token_hash,
        expires_at,
        used_at: null,
        created_at: new Date().toISOString(),
      }
      this.resetTokens.push(row)
      return { rows: [row], rowCount: 1 }
    }

    if (sql.startsWith('UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE token_hash = $1')) {
      const [token_hash] = params
      const row = this.resetTokens.find(
        (t) =>
          t.token_hash === token_hash &&
          !t.used_at &&
          new Date(t.expires_at).getTime() > Date.now()
      )
      if (!row) return { rows: [], rowCount: 0 }
      row.used_at = new Date().toISOString()
      return { rows: [{ id: row.id, user_id: row.user_id }], rowCount: 1 }
    }

    throw new Error(`Unhandled query in InMemoryAuthDb: ${sql}`)
  }
}

function randomSecretPassword(): string {
  return 'Pw-' + crypto.randomBytes(12).toString('base64url')
}

async function withAuthServer(
  db: InMemoryAuthDb,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = express()
  app.use(express.json())
  app.use('/api/auth', createAuthRouter(db))

  const server = http.createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
  const address = server.address()
  assert.ok(address && typeof address === 'object')
  const baseUrl = `http://127.0.0.1:${address.port}`

  try {
    await fn(baseUrl)
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
}

describe('DISHARI authentication & password hashing', () => {
  it('hashes passwords with bcrypt cost >= 12 and never compares plaintext', async () => {
    const rawPassword = randomSecretPassword()
    const hash1 = await hashPassword(rawPassword)
    const hash2 = await hashPassword(rawPassword)

    assert.notEqual(hash1, rawPassword)
    assert.notEqual(hash1, hash2, 'each hash must use a unique salt')
    assert.equal(isBcryptHash(hash1), true)
    assert.equal(getBcryptCost(hash1), BCRYPT_COST)
    assert.ok((getBcryptCost(hash1) ?? 0) >= 12)

    assert.equal(await verifyPassword(rawPassword, hash1), true)
    assert.equal(await verifyPassword(randomSecretPassword(), hash1), false)

    // Plaintext stored in hash slot must NEVER verify even if equal to input
    assert.equal(await verifyPassword(rawPassword, rawPassword), false)

    // Weak cost factors must be rejected
    await assert.rejects(() => hashPassword(rawPassword, 8))
  })

  it('registers with bcrypt hash, succeeds with correct password, fails with wrong password, and never stores raw password in DB', async () => {
    const db = new InMemoryAuthDb()
    const rawPassword = randomSecretPassword()
    const wrongPassword = randomSecretPassword()

    await withAuthServer(db, async (baseUrl) => {
      // 1. Register
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Test Citizen',
          phone: '+8801711000001',
          email: 'citizen.test@example.org',
          password: rawPassword,
        }),
      })
      assert.equal(regRes.status, 201)
      const regBody = (await regRes.json()) as any
      assert.equal(regBody.success, true)
      assert.equal(regBody.user.phone, '+8801711000001')
      assert.equal('password_hash' in regBody.user, false)
      assert.equal(JSON.stringify(regBody).includes(rawPassword), false)

      // Prove DB never contains the raw password
      assert.equal(db.users.length, 1)
      assert.equal(isBcryptHash(db.users[0].password_hash), true)
      assert.ok((getBcryptCost(db.users[0].password_hash!) ?? 0) >= 12)
      assert.equal(
        db.dumpSerializedState().includes(rawPassword),
        false,
        'database must never contain the raw password'
      )

      // 2. Login succeeds with correct password
      const okLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: '+8801711000001',
          password: rawPassword,
        }),
      })
      assert.equal(okLogin.status, 200)
      const okBody = (await okLogin.json()) as any
      assert.equal(okBody.success, true)
      assert.equal(okBody.user.id, regBody.user.id)
      assert.equal('password_hash' in okBody.user, false)

      // 3. Login fails with wrong password
      const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: '+8801711000001',
          password: wrongPassword,
        }),
      })
      assert.equal(badLogin.status, 401)

      // 4. Login fails with missing password
      const missingPw = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '+8801711000001' }),
      })
      assert.equal(missingPw.status, 400)

      // 5. Login for unknown user fails and does NOT auto-register
      const unknownLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: '+8801799999999',
          password: randomSecretPassword(),
        }),
      })
      assert.equal(unknownLogin.status, 401)
      assert.equal(db.users.length, 1, 'login must never auto-register unknown accounts')
    })
  })

  it('migrates legacy plaintext rows via force-reset, deletes plaintext, blocks login until reset, then allows login with new password', async () => {
    const db = new InMemoryAuthDb()
    const legacyPlaintext = randomSecretPassword()
    const newPassword = randomSecretPassword()
    const user = db.insertLegacyUser({
      full_name: 'Legacy User',
      phone: '+8801711000002',
      legacy_password: legacyPlaintext,
    })

    await withAuthServer(db, async (baseUrl) => {
      // Even before migration, login must never compare plaintext
      const preMigrationLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: user.phone,
          password: legacyPlaintext,
        }),
      })
      assert.equal(preMigrationLogin.status, 403)
      const preBody = (await preMigrationLogin.json()) as any
      assert.equal(preBody.code, 'PASSWORD_RESET_REQUIRED')

      // Run force-reset migration
      const summary = await migrateLegacyPasswords(db, { mode: 'force-reset' })
      assert.equal(summary.forcedReset, 1)
      assert.equal(summary.migratedToHash, 0)
      assert.equal(db.users[0].password_hash, null)
      assert.equal(db.users[0].password_reset_required, true)
      assert.ok(db.users[0].password_migrated_at)
      assert.equal(
        db.dumpSerializedState().includes(legacyPlaintext),
        false,
        'legacy plaintext value must be deleted from database'
      )

      // Complete password reset via controlled single-use token
      const { token } = await createPasswordResetToken(db, user.id)
      assert.equal(db.dumpSerializedState().includes(token), false, 'reset token must be stored hashed')

      const confirmRes = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      })
      assert.equal(confirmRes.status, 200)

      // Token replay must fail
      const replayRes = await fetch(`${baseUrl}/api/auth/password-reset/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: randomSecretPassword() }),
      })
      assert.equal(replayRes.status, 400)

      // Database never contains old or new raw passwords
      assert.equal(db.dumpSerializedState().includes(legacyPlaintext), false)
      assert.equal(db.dumpSerializedState().includes(newPassword), false)
      assert.equal(isBcryptHash(db.users[0].password_hash), true)
      assert.equal(db.users[0].password_reset_required, false)

      // Login fails with old password, succeeds with new password
      const oldPwLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user.phone, password: legacyPlaintext }),
      })
      assert.equal(oldPwLogin.status, 401)

      const newPwLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user.phone, password: newPassword }),
      })
      assert.equal(newPwLogin.status, 200)
    })
  })

  it('migrates legacy plaintext rows via controlled hash-in-place transition and deletes plaintext', async () => {
    const db = new InMemoryAuthDb()
    const legacyPlaintext = randomSecretPassword()
    const wrongPassword = randomSecretPassword()
    const user = db.insertLegacyUser({
      full_name: 'Controlled Transition User',
      phone: '+8801711000003',
      legacy_password: legacyPlaintext,
    })

    const summary = await migrateLegacyPasswords(db, { mode: 'hash-in-place' })
    assert.equal(summary.migratedToHash, 1)
    assert.equal(summary.forcedReset, 0)
    assert.equal(isBcryptHash(db.users[0].password_hash), true)
    assert.ok((getBcryptCost(db.users[0].password_hash!) ?? 0) >= 12)
    assert.equal(db.users[0].password_reset_required, false)
    assert.equal(
      db.dumpSerializedState().includes(legacyPlaintext),
      false,
      'plaintext value must be deleted after hash-in-place transition'
    )

    // Re-running migration is idempotent
    const secondRun = await migrateLegacyPasswords(db, { mode: 'hash-in-place' })
    assert.equal(secondRun.alreadyHashed, 1)
    assert.equal(secondRun.migratedToHash, 0)
    assert.equal(secondRun.forcedReset, 0)

    await withAuthServer(db, async (baseUrl) => {
      const okLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user.phone, password: legacyPlaintext }),
      })
      assert.equal(okLogin.status, 200)

      const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: user.phone, password: wrongPassword }),
      })
      assert.equal(badLogin.status, 401)
    })
  })
})

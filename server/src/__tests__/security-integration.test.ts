import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import http from 'node:http'
import { createApp } from '../app.js'
import type { DbQueryable } from '../auth/migration.js'
import { isBcryptHash, getBcryptCost } from '../auth/password.js'

interface FakeUser {
  id: number
  full_name: string
  phone: string
  email: string | null
  role: 'citizen' | 'admin'
  password_hash: string | null
  password_reset_required: boolean
  password_migrated_at: string | null
  citizen_id: string
  profile_data: Record<string, string>
  created_at: string
  updated_at: string
}

interface FakeSession {
  id: number
  user_id: number
  role: 'citizen' | 'admin'
  token_hash: string
  csrf_token: string
  expires_at: string
  revoked_at: string | null
  ip_address: string | null
  user_agent: string | null
}

interface FakeDoc {
  id: number
  user_id: number
  doc_type: string
  file_name: string
  storage_name: string
  file_size: number
  mime_type: string
  file_data: string
  sha256_hash: string
  status: string
  verified: boolean
  extracted_meta: Record<string, unknown>
  uploaded_at: string
  updated_at: string
  deleted_at: string | null
}

interface FakeAppRow {
  id: number
  docket_id: string
  user_id: number
  service_slug: string
  service_name_bn: string
  service_name_en: string
  status: string
  applicant_data: Record<string, unknown>
  documents_attached: unknown[]
  official_portal_url: string | null
  fill_task_id: string | null
  submitted_at: string
}

class FullInMemoryDb implements DbQueryable {
  users: FakeUser[] = []
  sessions: FakeSession[] = []
  documents: FakeDoc[] = []
  applications: FakeAppRow[] = []
  fillSessions: any[] = []
  fillSessionEvents: any[] = []
  auditLogs: any[] = []
  docsConfig = {
    is_public: true,
    start_date: '2026-06-10T00:00:00.000Z',
    end_date: '2030-12-31T23:59:59.000Z',
    updated_at: new Date().toISOString(),
  }
  private nextId = 1

  dumpAll(): string {
    return JSON.stringify({
      users: this.users,
      sessions: this.sessions,
      documents: this.documents,
      applications: this.applications,
      auditLogs: this.auditLogs,
    })
  }

  async query(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
    const sql = text.replace(/\s+/g, ' ').trim()

    if (sql === 'SELECT 1') return { rows: [{ '?column?': 1 }], rowCount: 1 }

    if (sql.startsWith('INSERT INTO audit_logs')) {
      this.auditLogs.push({ params })
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND LOWER(email) = $2)')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || (email && u.email?.toLowerCase() === email))
      return { rows: rows.map((u) => ({ id: u.id })), rowCount: rows.length }
    }

    if (sql.startsWith('INSERT INTO users (full_name, phone, email, password_hash, password_reset_required, citizen_id, role)')) {
      const [full_name, phone, email, password_hash, citizen_id] = params
      const row: FakeUser = {
        id: this.nextId++,
        full_name,
        phone,
        email,
        role: 'citizen',
        password_hash,
        password_reset_required: false,
        password_migrated_at: null,
        citizen_id,
        profile_data: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      this.users.push(row)
      return { rows: [row], rowCount: 1 }
    }

    if (sql.startsWith('SELECT id, full_name, phone, email, citizen_id, role, password_hash, password_reset_required FROM users WHERE phone = $1 OR LOWER(email) = $2')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || u.email?.toLowerCase() === email)
      return { rows: rows.map((u) => ({ ...u })), rowCount: rows.length }
    }

    if (sql.startsWith('SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = $1')) {
      const [id] = params
      const rows = this.users.filter((u) => u.id === id)
      return { rows: rows.map((u) => ({ ...u })), rowCount: rows.length }
    }

    if (sql.startsWith('INSERT INTO sessions')) {
      const [user_id, role, token_hash, csrf_token, expires_at, ip_address, user_agent] = params
      const s: FakeSession = {
        id: this.nextId++,
        user_id,
        role,
        token_hash,
        csrf_token,
        expires_at,
        revoked_at: null,
        ip_address,
        user_agent,
      }
      this.sessions.push(s)
      return { rows: [s], rowCount: 1 }
    }

    if (sql.includes('FROM sessions s LEFT JOIN users u')) {
      const [token_hash] = params
      const s = this.sessions.find((x) => x.token_hash === token_hash)
      if (!s) return { rows: [], rowCount: 0 }
      const u = this.users.find((x) => x.id === s.user_id)
      return {
        rows: [
          {
            session_id: s.id,
            user_id: s.user_id,
            session_role: s.role,
            csrf_token: s.csrf_token,
            expires_at: s.expires_at,
            revoked_at: s.revoked_at,
            full_name: u?.full_name ?? null,
            phone: u?.phone ?? null,
            email: u?.email ?? null,
            citizen_id: u?.citizen_id ?? null,
            user_role: u?.role ?? s.role,
          },
        ],
        rowCount: 1,
      }
    }

    if (sql.startsWith('UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = $1')) {
      const [token_hash] = params
      const s = this.sessions.find((x) => x.token_hash === token_hash && !x.revoked_at)
      if (!s) return { rows: [], rowCount: 0 }
      s.revoked_at = new Date().toISOString()
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1')) {
      const [userId] = params
      let count = 0
      for (const s of this.sessions) {
        if (s.user_id === userId && !s.revoked_at) {
          s.revoked_at = new Date().toISOString()
          count++
        }
      }
      return { rows: [], rowCount: count }
    }

    if (sql.startsWith('INSERT INTO documents')) {
      const [user_id, doc_type, file_name, storage_name, file_size, mime_type, file_data, sha256_hash, status, extracted_meta] =
        params
      const row: FakeDoc = {
        id: this.nextId++,
        user_id,
        doc_type,
        file_name,
        storage_name,
        file_size,
        mime_type,
        file_data,
        sha256_hash,
        status,
        verified: false,
        extracted_meta: JSON.parse(extracted_meta || '{}'),
        uploaded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deleted_at: null,
      }
      this.documents.push(row)
      return {
        rows: [
          {
            id: row.id,
            user_id: row.user_id,
            doc_type: row.doc_type,
            file_name: row.file_name,
            file_size: row.file_size,
            mime_type: row.mime_type,
            status: row.status,
            verified: row.verified,
            extracted_meta: row.extracted_meta,
            uploaded_at: row.uploaded_at,
          },
        ],
        rowCount: 1,
      }
    }

    if (sql.startsWith('SELECT id, user_id, doc_type, file_name, file_size, mime_type, status, verified, extracted_meta, uploaded_at, updated_at FROM documents WHERE user_id = $1')) {
      const [userId] = params
      const rows = this.documents
        .filter((d) => d.user_id === userId && !d.deleted_at)
        .map(({ file_data: _omitted, ...rest }) => rest)
      return { rows, rowCount: rows.length }
    }

    if (sql.startsWith('SELECT id, user_id, file_name, mime_type, file_data FROM documents WHERE id = $1 AND user_id = $2')) {
      const [id, userId] = params
      const rows = this.documents.filter((d) => d.id === id && d.user_id === userId && !d.deleted_at)
      return { rows, rowCount: rows.length }
    }

    if (sql.startsWith('DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING id')) {
      const [id, userId] = params
      const idx = this.documents.findIndex((d) => d.id === id && d.user_id === userId)
      if (idx === -1) return { rows: [], rowCount: 0 }
      const [removed] = this.documents.splice(idx, 1)
      return { rows: [{ id: removed.id, sha256_hash: removed.sha256_hash }], rowCount: 1 }
    }

    if (sql.startsWith('SELECT * FROM applications WHERE user_id = $1')) {
      const [userId] = params
      const rows = this.applications.filter((a) => a.user_id === userId)
      return { rows, rowCount: rows.length }
    }

    if (sql.startsWith('INSERT INTO applications')) {
      const [docket_id, user_id, service_slug, service_name_bn, service_name_en, applicant_data, documents_attached, official_portal_url] =
        params
      const row: FakeAppRow = {
        id: this.nextId++,
        docket_id,
        user_id,
        service_slug,
        service_name_bn,
        service_name_en,
        status: 'ready',
        applicant_data: JSON.parse(applicant_data || '{}'),
        documents_attached: JSON.parse(documents_attached || '[]'),
        official_portal_url,
        fill_task_id: null,
        submitted_at: new Date().toISOString(),
      }
      this.applications.push(row)
      return { rows: [row], rowCount: 1 }
    }

    if (sql.startsWith('SELECT is_public, start_date, end_date, updated_at FROM docs_config WHERE id = 1')) {
      return { rows: [{ ...this.docsConfig }], rowCount: 1 }
    }

    if (sql.startsWith('INSERT INTO docs_config')) {
      const [is_public, start_date, end_date] = params
      this.docsConfig = {
        is_public,
        start_date,
        end_date,
        updated_at: new Date().toISOString(),
      }
      return { rows: [{ ...this.docsConfig }], rowCount: 1 }
    }

    throw new Error(`Unhandled SQL in FullInMemoryDb: ${sql}`)
  }
}

function randomPassword(): string {
  return 'Sec-' + crypto.randomBytes(12).toString('base64url')
}

// Valid 1x1 PNG magic bytes
const VALID_PNG_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

function extractCookieHeader(res: Response): { cookieHeader: string; csrfToken: string } {
  const rawCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : []
  const pairs: string[] = []
  let csrfToken = ''
  for (const c of rawCookies) {
    const pair = c.split(';')[0].trim()
    pairs.push(pair)
    if (pair.startsWith('dishari_csrf=')) {
      csrfToken = decodeURIComponent(pair.slice('dishari_csrf='.length))
    }
  }
  return { cookieHeader: pairs.join('; '), csrfToken }
}

async function withServer(
  db: FullInMemoryDb,
  opts: { adminKey?: string; loginRateLimitMax?: number } = {},
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApp(db, {
    authOptions: {
      loginRateLimitMax: opts.loginRateLimitMax ?? 20,
      getAdminKey: () => opts.adminKey,
    },
  })
  const server = http.createServer(app)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()))
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const baseUrl = `http://127.0.0.1:${addr.port}`
  try {
    await fn(baseUrl)
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
}

describe('DISHARI Full-Stack Security & Authorization Integration', () => {
  it('enforces session auth, CSRF, logout revocation, and strict two-user IDOR isolation', async () => {
    const db = new FullInMemoryDb()
    const pwA = randomPassword()
    const pwB = randomPassword()

    await withServer(db, {}, async (baseUrl) => {
      // Unauthenticated request to protected endpoints must fail with 401
      const unauthDocs = await fetch(`${baseUrl}/api/documents?userId=1`, {
        headers: { 'x-user-id': '1' },
      })
      assert.equal(unauthDocs.status, 401)

      // Register User A
      const regA = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Citizen Alpha',
          phone: '+8801711111111',
          email: 'alpha@example.org',
          password: pwA,
        }),
      })
      assert.equal(regA.status, 201)
      const authA = extractCookieHeader(regA)
      assert.ok(authA.cookieHeader.includes('dishari_session='))
      assert.ok(authA.csrfToken.length >= 16)

      // Raw password must never appear in DB; hash must be bcrypt cost >= 12
      assert.equal(db.dumpAll().includes(pwA), false)
      assert.equal(isBcryptHash(db.users[0].password_hash), true)
      assert.ok((getBcryptCost(db.users[0].password_hash!) ?? 0) >= 12)

      // CSRF protection: cookie-authenticated POST without X-CSRF-Token must fail with 403
      const noCsrfUpload = await fetch(`${baseUrl}/api/documents/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: authA.cookieHeader,
        },
        body: JSON.stringify({
          docType: 'nid_front',
          fileName: 'nid.png',
          fileData: VALID_PNG_BASE64,
        }),
      })
      assert.equal(noCsrfUpload.status, 403)

      // User A uploads valid PNG with CSRF token -> encrypted at rest, verified=false, status='uploaded'
      const uploadA = await fetch(`${baseUrl}/api/documents/upload`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: authA.cookieHeader,
          'X-CSRF-Token': authA.csrfToken,
        },
        body: JSON.stringify({
          docType: 'nid_front',
          fileName: 'nid.png',
          fileData: VALID_PNG_BASE64,
        }),
      })
      assert.equal(uploadA.status, 201)
      const uploadABody = (await uploadA.json()) as any
      assert.equal(uploadABody.document.verified, false)
      assert.equal(uploadABody.document.status, 'uploaded')
      assert.ok(db.documents[0].file_data.startsWith('enc:v1:'), 'document must be encrypted at rest')

      // List endpoint must NEVER return file_data
      const listA = await fetch(`${baseUrl}/api/documents`, {
        headers: { Cookie: authA.cookieHeader },
      })
      assert.equal(listA.status, 200)
      const listABody = (await listA.json()) as any[]
      assert.equal(listABody.length, 1)
      assert.equal('file_data' in listABody[0], false)

      // Download endpoint returns decrypted bytes with nosniff + sandbox CSP + attachment
      const dlA = await fetch(`${baseUrl}/api/documents/${uploadABody.document.id}/download`, {
        headers: { Cookie: authA.cookieHeader },
      })
      assert.equal(dlA.status, 200)
      assert.equal(dlA.headers.get('x-content-type-options'), 'nosniff')
      assert.ok(dlA.headers.get('content-security-policy')?.includes('sandbox'))
      assert.ok(dlA.headers.get('content-disposition')?.startsWith('attachment;'))

      // Register User B
      const regB = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Citizen Beta',
          phone: '+8801722222222',
          email: 'beta@example.org',
          password: pwB,
        }),
      })
      assert.equal(regB.status, 201)
      const authB = extractCookieHeader(regB)

      // User B tries to list User A's docs via spoofed x-user-id / ?userId= -> sees 0 docs
      const spoofListB = await fetch(`${baseUrl}/api/documents?userId=${db.users[0].id}`, {
        headers: {
          Cookie: authB.cookieHeader,
          'x-user-id': String(db.users[0].id),
        },
      })
      assert.equal(spoofListB.status, 200)
      assert.deepEqual(await spoofListB.json(), [])

      // User B cannot download or delete User A's document -> 404
      const dlB = await fetch(`${baseUrl}/api/documents/${uploadABody.document.id}/download`, {
        headers: { Cookie: authB.cookieHeader },
      })
      assert.equal(dlB.status, 404)

      const delB = await fetch(`${baseUrl}/api/documents/${uploadABody.document.id}`, {
        method: 'DELETE',
        headers: {
          Cookie: authB.cookieHeader,
          'X-CSRF-Token': authB.csrfToken,
        },
      })
      assert.equal(delB.status, 404)
      assert.equal(db.documents.length, 1, 'User A document must remain intact')

      // Logout revokes User A's session immediately
      const logoutA = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: {
          Cookie: authA.cookieHeader,
          'X-CSRF-Token': authA.csrfToken,
        },
      })
      assert.equal(logoutA.status, 200)

      const afterLogout = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: authA.cookieHeader },
      })
      assert.equal(afterLogout.status, 401)
    })
  })

  it('rejects unsafe uploads (HTML, SVG, active-content PDF, spoofed MIME) and expired sessions', async () => {
    const db = new FullInMemoryDb()
    const pw = randomPassword()

    await withServer(db, {}, async (baseUrl) => {
      const reg = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Upload Tester',
          phone: '+8801733333333',
          password: pw,
        }),
      })
      const auth = extractCookieHeader(reg)

      const htmlPayload = 'data:text/html;base64,' + Buffer.from('<script>alert(1)</script>').toString('base64')
      const svgPayload = 'data:image/svg+xml;base64,' + Buffer.from('<svg onload=alert(1)></svg>').toString('base64')
      const spoofedPng = 'data:image/png;base64,' + Buffer.from('<html>not a png</html>').toString('base64')
      const jsPdf = 'data:application/pdf;base64,' + Buffer.from('%PDF-1.7\n/JavaScript (alert(1))').toString('base64')

      for (const badData of [htmlPayload, svgPayload, spoofedPng, jsPdf, 'not-base64!!!']) {
        const res = await fetch(`${baseUrl}/api/documents/upload`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Cookie: auth.cookieHeader,
            'X-CSRF-Token': auth.csrfToken,
          },
          body: JSON.stringify({
            docType: 'nid_front',
            fileName: 'evil.png',
            fileData: badData,
          }),
        })
        assert.equal(res.status, 400, `expected 400 for unsafe payload`)
      }
      assert.equal(db.documents.length, 0)

      // Expire the session in DB and confirm 401
      db.sessions[0].expires_at = new Date(Date.now() - 60_000).toISOString()
      const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: auth.cookieHeader },
      })
      assert.equal(expiredRes.status, 401)
    })
  })

  it('enforces admin authentication, role authorization, audit logging, and login rate limiting', async () => {
    const db = new FullInMemoryDb()
    const adminSecret = 'adm-' + crypto.randomBytes(16).toString('hex')
    const citizenPw = randomPassword()

    await withServer(db, { adminKey: adminSecret, loginRateLimitMax: 3 }, async (baseUrl) => {
      // Unauthenticated PUT /api/docs/config -> 401
      const unauthPut = await fetch(`${baseUrl}/api/docs/config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: false }),
      })
      assert.equal(unauthPut.status, 401)

      // Citizen user cannot update docs config -> 403
      const regCitizen = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Regular Citizen',
          phone: '+8801744444444',
          password: citizenPw,
        }),
      })
      const citizenAuth = extractCookieHeader(regCitizen)
      const citizenPut = await fetch(`${baseUrl}/api/docs/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: citizenAuth.cookieHeader,
          'X-CSRF-Token': citizenAuth.csrfToken,
        },
        body: JSON.stringify({ isPublic: false }),
      })
      assert.equal(citizenPut.status, 403)

      // Wrong admin key -> 401
      const badAdmin = await fetch(`${baseUrl}/api/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: 'wrong-key' }),
      })
      assert.equal(badAdmin.status, 401)

      // Valid admin key -> 200 + admin session cookie -> PUT succeeds & logs audit
      const okAdmin = await fetch(`${baseUrl}/api/auth/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminKey: adminSecret }),
      })
      assert.equal(okAdmin.status, 200)
      const adminAuth = extractCookieHeader(okAdmin)

      const adminPut = await fetch(`${baseUrl}/api/docs/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Cookie: adminAuth.cookieHeader,
          'X-CSRF-Token': adminAuth.csrfToken,
        },
        body: JSON.stringify({ isPublic: false }),
      })
      assert.equal(adminPut.status, 200)
      assert.equal(db.docsConfig.is_public, false)
      assert.ok(db.auditLogs.length >= 2)

      // Rate-limited login attempts (limit=3; already used 2 on admin/login? No, separate route hits same limiter)
      const third = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '+8801744444444', password: 'wrong' }),
      })
      assert.equal(third.status, 401)

      const fourth = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '+8801744444444', password: 'wrong' }),
      })
      assert.equal(fourth.status, 429)
    })
  })
})

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import http from 'node:http'
import { createApp } from '../app.js'
import type { DbQueryable } from '../auth/migration.js'
import { signScopedToken } from '../fillTokens.js'
import { clearOcrCache } from '../ocrEngine.js'

const PNG_DATA_URI_A =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const PNG_DATA_URI_B =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

class DeleteTestDb implements DbQueryable {
  users: any[] = []
  sessions: any[] = []
  documents: any[] = []
  auditLogs: any[] = []
  failNextDelete = false
  private nextId = 1

  async query(text: string, params: any[] = []): Promise<{ rows: any[]; rowCount: number }> {
    const sql = text.replace(/\s+/g, ' ').trim()

    if (sql.startsWith('INSERT INTO audit_logs')) {
      this.auditLogs.push(params)
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('SELECT id FROM users WHERE phone = $1 OR ($2::text IS NOT NULL AND LOWER(email) = $2)')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || (email && u.email?.toLowerCase() === email))
      return { rows: rows.map((u) => ({ id: u.id })), rowCount: rows.length }
    }

    if (sql.startsWith('INSERT INTO users (full_name, phone, email, password_hash, password_reset_required, citizen_id, role)')) {
      const [full_name, phone, email, password_hash, citizen_id] = params
      const row = {
        id: this.nextId++,
        full_name,
        phone,
        email,
        role: 'citizen',
        password_hash,
        password_reset_required: false,
        citizen_id,
        profile_data: {},
        created_at: new Date().toISOString(),
      }
      this.users.push(row)
      return { rows: [row], rowCount: 1 }
    }

    if (sql.startsWith('SELECT id, full_name, phone, email, citizen_id, role, password_hash, password_reset_required FROM users WHERE phone = $1 OR LOWER(email) = $2')) {
      const [phone, email] = params
      const rows = this.users.filter((u) => u.phone === phone || u.email?.toLowerCase() === email)
      return { rows: rows.map((u) => ({ ...u })), rowCount: rows.length }
    }

    if (sql.startsWith('UPDATE users SET profile_data =')) {
      return { rows: [], rowCount: 1 }
    }

    if (sql.startsWith('INSERT INTO sessions')) {
      const [user_id, role, token_hash, csrf_token, expires_at] = params
      const s = { id: this.nextId++, user_id, role, token_hash, csrf_token, expires_at, revoked_at: null }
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

    if (sql.startsWith('INSERT INTO documents') && sql.includes("'exam_result'")) {
      const [user_id, file_name, storage_name, file_size, file_data, sha256_hash, extracted_meta] = params
      const row = {
        id: this.nextId++,
        user_id,
        doc_type: 'exam_result',
        file_name,
        storage_name,
        file_size,
        mime_type: 'application/json',
        file_data,
        sha256_hash,
        status: 'user_confirmed',
        verified: false,
        extracted_meta: JSON.parse(extracted_meta || '{}'),
        uploaded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        deleted_at: null,
      }
      this.documents.push(row)
      return { rows: [row], rowCount: 1 }
    }

    if (sql.startsWith('INSERT INTO documents')) {
      const [user_id, doc_type, file_name, storage_name, file_size, mime_type, file_data, sha256_hash, status, extracted_meta] =
        params
      const row = {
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
      return { rows: [row], rowCount: 1 }
    }

    if (sql.includes('FROM documents WHERE user_id = $1 AND deleted_at IS NULL')) {
      const [userId] = params
      const rows = this.documents
        .filter((d) => d.user_id === userId && !d.deleted_at)
        .map(({ file_data: _omit, ...rest }) => rest)
      return { rows, rowCount: rows.length }
    }

    if (sql.includes('FROM documents WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL')) {
      const [id, userId] = params
      const rows = this.documents.filter((d) => d.id === id && d.user_id === userId && !d.deleted_at)
      return { rows, rowCount: rows.length }
    }

    if (sql.startsWith('DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING id')) {
      if (this.failNextDelete) {
        this.failNextDelete = false
        throw new Error('Simulated DB delete failure')
      }
      const [id, userId] = params
      const idx = this.documents.findIndex((d) => d.id === id && d.user_id === userId)
      if (idx === -1) return { rows: [], rowCount: 0 }
      const [removed] = this.documents.splice(idx, 1)
      return { rows: [{ id: removed.id, sha256_hash: removed.sha256_hash }], rowCount: 1 }
    }

    throw new Error(`Unhandled SQL in DeleteTestDb: ${sql}`)
  }
}

function extractAuth(res: Response) {
  const raw = res.headers.getSetCookie ? res.headers.getSetCookie() : []
  const pairs: string[] = []
  let csrf = ''
  for (const c of raw) {
    const p = c.split(';')[0].trim()
    pairs.push(p)
    if (p.startsWith('dishari_csrf=')) csrf = decodeURIComponent(p.slice('dishari_csrf='.length))
  }
  return { cookie: pairs.join('; '), csrf }
}

async function withDeleteServer(db: DeleteTestDb, fn: (baseUrl: string) => Promise<void>) {
  const app = createApp(db)
  const server = http.createServer(app)
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()))
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const baseUrl = `http://127.0.0.1:${addr.port}`
  try {
    await fn(baseUrl)
  } finally {
    await new Promise<void>((r) => server.close(() => r()))
  }
}

describe('Document Locker Permanent Deletion (All 9 Scenarios)', () => {
  it('Scenarios 1-9: permanent delete persists across refresh/re-login, preserves other docs & exam results, blocks cross-user delete, handles DB failure, and invalidates storage URLs', async () => {
    clearOcrCache()
    const db = new DeleteTestDb()
    const pwA = 'Pw-' + crypto.randomBytes(10).toString('base64url')
    const pwB = 'Pw-' + crypto.randomBytes(10).toString('base64url')

    await withDeleteServer(db, async (baseUrl) => {
      // Register User A & User B
      const regA = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'User Alpha', phone: '+8801755000001', password: pwA }),
      })
      const userAId = ((await regA.json()) as any).user.id as number
      let authA = extractAuth(regA)

      const regB = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'User Beta', phone: '+8801755000002', password: pwB }),
      })
      const authB = extractAuth(regB)

      // Upload 2 documents (1 OCR-processed admit card + 1 NID) + save 1 exam result
      const up1 = await fetch(`${baseUrl}/api/documents/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
        body: JSON.stringify({
          docType: 'educational_transcript',
          fileName: 'ssc-admit.png',
          fileData: PNG_DATA_URI_A,
          extractedMeta: { exam_name: 'SSC', roll: '145892', reg_no: '1510928374', board: 'Dhaka', exam_year: '2022' },
        }),
      })
      assert.equal(up1.status, 201)
      const doc1Id = ((await up1.json()) as any).document.id as number

      const up2 = await fetch(`${baseUrl}/api/documents/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
        body: JSON.stringify({
          docType: 'nid_front',
          fileName: 'nid-front.png',
          fileData: PNG_DATA_URI_B,
        }),
      })
      assert.equal(up2.status, 201)
      const doc2Id = ((await up2.json()) as any).document.id as number

      const saveExamRes = await fetch(`${baseUrl}/api/result/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
        body: JSON.stringify({
          studentName: 'User Alpha',
          roll: '145892',
          registration: '1510928374',
          gpa: 5.0,
          grade: 'A+',
          resultStatus: 'passed',
          board: 'Dhaka',
          examYear: '2022',
          examType: 'SSC',
        }),
      })
      assert.equal(saveExamRes.status, 201)
      const examResultDocId = ((await saveExamRes.json()) as any).document.id as number

      // Issue a signed fill-file token BEFORE deletion (Scenario 9)
      const { token: fileToken } = signScopedToken({
        scope: 'fill_file',
        userId: userAId,
        docId: doc1Id,
      })

      // Scenario 6: User B attempts to delete User A's document -> rejected (404)
      const crossDel = await fetch(`${baseUrl}/api/documents/${doc1Id}`, {
        method: 'DELETE',
        headers: { Cookie: authB.cookie, 'X-CSRF-Token': authB.csrf },
      })
      assert.equal(crossDel.status, 404)
      assert.equal(db.documents.length, 3)

      // Scenario 7: Simulate backend DB failure during delete -> 500, document remains intact
      db.failNextDelete = true
      const failedDel = await fetch(`${baseUrl}/api/documents/${doc1Id}`, {
        method: 'DELETE',
        headers: { Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
      })
      assert.equal(failedDel.status, 500)
      assert.equal(db.documents.length, 3, 'document must remain when backend deletion fails')

      // Scenarios 1, 4, 5: Permanently delete OCR-processed doc1 -> succeeds, doc2 & exam_result untouched
      const okDel1 = await fetch(`${baseUrl}/api/documents/${doc1Id}`, {
        method: 'DELETE',
        headers: { Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
      })
      assert.equal(okDel1.status, 200)
      const okDel1Body = (await okDel1.json()) as any
      assert.equal(okDel1Body.success, true)
      assert.equal(okDel1Body.deletedId, doc1Id)

      // Scenario 1 & 2: Refetch GET /api/documents (no-store) -> doc1 does NOT reappear, doc2 & exam_result intact
      const refetch1 = await fetch(`${baseUrl}/api/documents`, {
        headers: { Cookie: authA.cookie },
      })
      assert.equal(refetch1.status, 200)
      assert.equal(refetch1.headers.get('cache-control'), 'no-store, private')
      const docsAfter1 = (await refetch1.json()) as any[]
      assert.equal(docsAfter1.some((d) => d.id === doc1Id), false, 'deleted doc1 must not reappear')
      assert.equal(docsAfter1.some((d) => d.id === doc2Id), true, 'doc2 must remain untouched')
      assert.equal(docsAfter1.some((d) => d.id === examResultDocId), true, 'saved exam result must remain untouched')

      // Scenario 9: Deleted doc1 is no longer accessible via download OR previously signed fill-file token
      const dlDeleted = await fetch(`${baseUrl}/api/documents/${doc1Id}/download`, {
        headers: { Cookie: authA.cookie },
      })
      assert.equal(dlDeleted.status, 404)

      const signedDeleted = await fetch(`${baseUrl}/api/fill-files/${encodeURIComponent(fileToken)}`)
      assert.equal(signedDeleted.status, 404)

      // Scenario 3: Log out -> Log in again -> deleted doc1 still does NOT reappear
      await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
      })
      const relogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '+8801755000001', password: pwA }),
      })
      assert.equal(relogin.status, 200)
      authA = extractAuth(relogin)

      const refetchAfterLogin = await fetch(`${baseUrl}/api/documents`, {
        headers: { Cookie: authA.cookie },
      })
      const docsAfterLogin = (await refetchAfterLogin.json()) as any[]
      assert.equal(docsAfterLogin.some((d) => d.id === doc1Id), false)

      // Scenario 8: Delete second document -> both deletions persist
      const okDel2 = await fetch(`${baseUrl}/api/documents/${doc2Id}`, {
        method: 'DELETE',
        headers: { Cookie: authA.cookie, 'X-CSRF-Token': authA.csrf },
      })
      assert.equal(okDel2.status, 200)

      const finalDocs = (await (
        await fetch(`${baseUrl}/api/documents`, { headers: { Cookie: authA.cookie } })
      ).json()) as any[]
      assert.equal(finalDocs.some((d) => d.id === doc1Id), false)
      assert.equal(finalDocs.some((d) => d.id === doc2Id), false)
      assert.equal(finalDocs.some((d) => d.id === examResultDocId), true)
    })
  })
})

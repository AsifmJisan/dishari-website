import { after, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import http from 'node:http'
import { createApp } from '../app.js'
import type { DbQueryable } from '../auth/migration.js'
import { encryptDocumentBytes, packEncryptedFileData } from '../documents/storage.js'
import { clearOcrCache, runJavaScriptOCR, terminateSharedOcrWorkers } from '../ocrEngine.js'
import type { FetchLike } from '../resultFetcher.js'

const VALID_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
)

class ExamTestDb implements DbQueryable {
  users: any[] = []
  sessions: any[] = []
  documents: any[] = []
  auditLogs: any[] = []
  private nextId = 1

  seedLockerDoc(params: {
    userId: number
    docType: string
    fileName: string
    mimeType?: string
    fileBytes?: Buffer
    extractedMeta?: Record<string, unknown>
  }) {
    const bytes = params.fileBytes ?? VALID_PNG_BYTES
    const encrypted = packEncryptedFileData(encryptDocumentBytes(bytes))
    const sha256 = crypto.createHash('sha256').update(bytes).digest('hex')
    const row = {
      id: this.nextId++,
      user_id: params.userId,
      doc_type: params.docType,
      file_name: params.fileName,
      storage_name: `${crypto.randomUUID()}.png`,
      file_size: bytes.length,
      mime_type: params.mimeType ?? 'image/png',
      file_data: encrypted,
      sha256_hash: sha256,
      status: 'uploaded',
      verified: false,
      extracted_meta: params.extractedMeta ?? {},
      uploaded_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    }
    this.documents.push(row)
    return row
  }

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
        created_at: new Date().toISOString(),
      }
      this.users.push(row)
      return { rows: [row], rowCount: 1 }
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

    if (sql.includes('FROM documents WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL')) {
      const [id, userId] = params
      const rows = this.documents.filter((d) => d.id === id && d.user_id === userId && !d.deleted_at)
      return { rows: rows.map((d) => ({ ...d })), rowCount: rows.length }
    }

    if (sql.includes('FROM documents WHERE user_id = $1 AND deleted_at IS NULL')) {
      const [userId] = params
      const rows = this.documents.filter((d) => d.user_id === userId && !d.deleted_at)
      return { rows: rows.map((d) => ({ ...d })), rowCount: rows.length }
    }

    if (sql.startsWith('UPDATE documents SET extracted_meta = $1::jsonb')) {
      const [metaJson, id, userId] = params
      const row = this.documents.find((d) => d.id === id && d.user_id === userId)
      if (row) row.extracted_meta = JSON.parse(metaJson)
      return { rows: [], rowCount: row ? 1 : 0 }
    }

    throw new Error(`Unhandled SQL in ExamTestDb: ${sql}`)
  }
}

function createMockBoardProvider(): { fetchImpl: FetchLike; lastSubmittedParams: () => URLSearchParams | null } {
  let submitted: URLSearchParams | null = null

  const fetchImpl: FetchLike = async (input, init) => {
    const url = String(input)
    if (url.endsWith('/') || url.includes('/v2/home')) {
      return new Response('<html><body>Board Portal Ready</body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html', 'set-cookie': 'PHPSESSID=testsession123; Path=/' },
      })
    }
    if (url.includes('/v2/captcha')) {
      return new Response(VALID_PNG_BYTES, {
        status: 200,
        headers: { 'content-type': 'image/png' },
      })
    }
    if (url.includes('/v2/getres')) {
      submitted = new URLSearchParams(String(init?.body || ''))
      const payload = {
        status: 0,
        res: {
          name: 'TANVIR AHMED',
          roll_no: submitted.get('roll'),
          regno: submitted.get('reg'),
          fname: 'MD RAHMAN',
          mname: 'FATEMA BEGUM',
          stud_group: 'Science',
          inst_name: 'DHAKA RESIDENTIAL MODEL COLLEGE',
          board_name: submitted.get('board'),
          gpa: '5.00',
          result: 'GPA=5.00',
          display_details: {
            '101': 'A+',
            '107': 'A+',
            '109': 'A+',
          },
        },
      }
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    }
    return new Response('Not Found', { status: 404 })
  }

  return { fetchImpl, lastSubmittedParams: () => submitted }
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

async function withExamServer(
  db: ExamTestDb,
  opts: { resultFetchImpl?: FetchLike; ocrRunner?: typeof runJavaScriptOCR },
  fn: (baseUrl: string) => Promise<void>
) {
  const app = createApp(db, {
    resultFetchImpl: opts.resultFetchImpl,
    ocrRunner: opts.ocrRunner,
  })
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

async function registerCitizen(baseUrl: string, phone: string) {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Exam Citizen',
      phone,
      password: 'Pw-' + crypto.randomBytes(10).toString('base64url'),
    }),
  })
  assert.equal(res.status, 201)
  const body = (await res.json()) as any
  return { userId: body.user.id as number, ...extractAuth(res) }
}

describe('Jonobondhu AI Smart Exam Result & Locker Integration (Tests 1–6, 9–10)', () => {
  after(async () => {
    await terminateSharedOcrWorkers()
  })

  it('Test 1: SSC Admit Card exists in Locker -> User requests SSC result -> No upload requested -> Result retrieved', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002001')
      db.seedLockerDoc({
        userId: user.userId,
        docType: 'educational_transcript',
        fileName: 'ssc-admit-card-dhaka.png',
        extractedMeta: {
          exam_name: 'SSC',
          roll: '145892',
          reg_no: '1510928374',
          board: 'Dhaka',
          exam_year: '2022',
        },
      })

      const lookup = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'SSC' }),
      })
      assert.equal(lookup.status, 200)
      const body = (await lookup.json()) as any
      assert.equal(body.status, 'ready')
      assert.equal(body.document.fileName, 'ssc-admit-card-dhaka.png')
      assert.equal(body.foundFields.roll, '145892')
      assert.equal(body.foundFields.registration, '1510928374')
      assert.ok(body.sessionId)
      assert.ok(body.captchaImage)

      const fetchRes = await fetch(`${baseUrl}/api/result/hsc/fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ sessionId: body.sessionId, captchaAnswer: '1234' }),
      })
      assert.equal(fetchRes.status, 200)
      const resultBody = (await fetchRes.json()) as any
      assert.equal(resultBody.success, true)
      assert.equal(resultBody.result.studentName, 'TANVIR AHMED')
      assert.equal(resultBody.result.institutionName, 'DHAKA RESIDENTIAL MODEL COLLEGE')
      assert.equal(resultBody.result.gpa, 5)
      assert.equal(resultBody.result.examType, 'SSC')
    })
  })

  it('Test 2: SSC Admit Card exists in Locker, user requests HSC result -> AI requests HSC Admit Card', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002002')
      db.seedLockerDoc({
        userId: user.userId,
        docType: 'educational_transcript',
        fileName: 'ssc-admit-card.png',
        extractedMeta: { exam_name: 'SSC', roll: '145892', reg_no: '1510928374', board: 'Dhaka', exam_year: '2022' },
      })

      const lookup = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'HSC' }),
      })
      assert.equal(lookup.status, 200)
      const body = (await lookup.json()) as any
      assert.equal(body.status, 'not_found')
      assert.equal(
        body.messageEn,
        "I couldn't find your HSC Admit Card in your Document Locker. Please upload your HSC Admit Card to continue."
      )
    })
  })

  it('Test 3: No Admit Card exists in Locker -> AI requests the required document', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002003')

      const lookup = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'SSC' }),
      })
      assert.equal(lookup.status, 200)
      const body = (await lookup.json()) as any
      assert.equal(body.status, 'not_found')
      assert.equal(
        body.messageEn,
        "I couldn't find your SSC Admit Card in your Document Locker. Please upload your SSC Admit Card to continue."
      )
    })
  })

  it('Test 4: Document has missing Roll or Registration -> AI asks ONLY for missing information', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()
    const noopOcr: typeof runJavaScriptOCR = async () => ({
      success: false,
      document: {},
      rawText: '',
    })

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl, ocrRunner: noopOcr }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002004')
      db.seedLockerDoc({
        userId: user.userId,
        docType: 'educational_transcript',
        fileName: 'hsc-admit-partial.png',
        extractedMeta: { exam_name: 'HSC', reg_no: '1810928374', board: 'Cumilla', exam_year: '2024' },
      })

      const lookup = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'HSC' }),
      })
      assert.equal(lookup.status, 200)
      const body = (await lookup.json()) as any
      assert.equal(body.status, 'incomplete_fields')
      assert.deepEqual(body.missingFields, ['roll'])
      assert.equal(body.foundFields.registration, '1810928374')
      assert.equal(body.foundFields.board, 'comilla')
      assert.equal(body.foundFields.examYear, '2024')
    })
  })

  it('Test 5: Manual Roll + Registration + Board + Year result checking works correctly with normalization', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002005')

      const initRes = await fetch(`${baseUrl}/api/result/hsc/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({
          examType: 'HSC',
          roll: '234510',
          registration: '1710928374',
          board: 'Chattogram',
          examYear: '2024',
        }),
      })
      assert.equal(initRes.status, 200)
      const initBody = (await initRes.json()) as any
      assert.equal(initBody.confirmedFields.board, 'chittagong')
      assert.equal(initBody.confirmedFields.examType, 'hsc')

      const fetchRes = await fetch(`${baseUrl}/api/result/hsc/fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({
          sessionId: initBody.sessionId,
          captchaAnswer: '5678',
          roll: '234510',
          registration: '1710928374',
          board: 'Chattogram',
          examYear: '2024',
          examType: 'HSC',
        }),
      })
      assert.equal(fetchRes.status, 200)
      const paramsSent = provider.lastSubmittedParams()
      assert.equal(paramsSent?.get('board'), 'chittagong')
      assert.equal(paramsSent?.get('exam'), 'hsc')
      assert.equal(paramsSent?.get('year'), '2024')
      assert.equal(paramsSent?.get('roll'), '234510')
      assert.equal(paramsSent?.get('reg'), '1710928374')
    })
  })

  it('Test 6: Invalid examination information returns proper 400 error message (no fake results)', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002006')

      const badRes = await fetch(`${baseUrl}/api/result/hsc/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({
          examType: 'SSC',
          roll: '12',
          registration: '1510928374',
          board: 'Dhaka',
          examYear: '1900',
        }),
      })
      assert.equal(badRes.status, 400)
      const body = (await badRes.json()) as any
      assert.ok(typeof body.error === 'string' && body.error.length > 0)
    })
  })

  it('Test 9: Previously processed document reuses cached OCR result and invalidates when content changes', async () => {
    clearOcrCache()
    const db = new ExamTestDb()
    let ocrInvocations = 0

    const mockOcr: typeof runJavaScriptOCR = async (buf) => {
      ocrInvocations += 1
      const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 6)
      return {
        success: true,
        cached: false,
        rawText: `SSC Exam 2023 Roll 145892 Reg 1510928374 Dhaka ${hash}`,
        document: {
          exam_name: 'SSC',
          roll: '145892',
          reg_no: '1510928374',
          board: 'Dhaka',
          exam_year: '2023',
        },
      }
    }

    const provider = createMockBoardProvider()
    await withExamServer(db, { resultFetchImpl: provider.fetchImpl, ocrRunner: mockOcr }, async (baseUrl) => {
      const user = await registerCitizen(baseUrl, '+8801711002009')
      const doc = db.seedLockerDoc({
        userId: user.userId,
        docType: 'educational_transcript',
        fileName: 'ssc-admit-uncached.png',
        extractedMeta: {},
      })

      const first = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'SSC' }),
      })
      assert.equal(first.status, 200)
      assert.equal(ocrInvocations, 1)

      const second = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'SSC' }),
      })
      assert.equal(second.status, 200)
      const secondBody = (await second.json()) as any
      assert.equal(secondBody.usedCachedOcr, true)
      assert.equal(ocrInvocations, 1)

      // Invalidate when document content hash changes
      doc.sha256_hash = crypto.randomBytes(32).toString('hex')
      const third = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: user.cookie, 'X-CSRF-Token': user.csrf },
        body: JSON.stringify({ examType: 'SSC' }),
      })
      assert.equal(third.status, 200)
      assert.equal(ocrInvocations, 2)
    })
  })

  it('Test 10: Different user attempts to access another user document -> Access denied / isolated', async () => {
    const db = new ExamTestDb()
    const provider = createMockBoardProvider()

    await withExamServer(db, { resultFetchImpl: provider.fetchImpl }, async (baseUrl) => {
      const userA = await registerCitizen(baseUrl, '+8801711002010')
      const userB = await registerCitizen(baseUrl, '+8801711002011')

      const docA = db.seedLockerDoc({
        userId: userA.userId,
        docType: 'educational_transcript',
        fileName: 'user-a-ssc-admit.png',
        extractedMeta: { exam_name: 'SSC', roll: '145892', reg_no: '1510928374', board: 'Dhaka', exam_year: '2022' },
      })

      // User B tries to look up User A's SSC admit card (even passing docA.id directly)
      const lookupB = await fetch(`${baseUrl}/api/result/locker-lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userB.cookie, 'X-CSRF-Token': userB.csrf },
        body: JSON.stringify({ examType: 'SSC', documentId: docA.id }),
      })
      assert.equal(lookupB.status, 200)
      const bodyB = (await lookupB.json()) as any
      assert.equal(bodyB.status, 'not_found')

      // User B tries to download User A's document directly -> 404
      const dlB = await fetch(`${baseUrl}/api/documents/${docA.id}/download`, {
        headers: { Cookie: userB.cookie },
      })
      assert.equal(dlB.status, 404)
    })
  })
})

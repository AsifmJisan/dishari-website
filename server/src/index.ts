import express from 'express'
import cors from 'cors'
import crypto from 'crypto'
import dotenv from 'dotenv'
import { pool } from './db.js'
import { initDatabase } from './schema.js'
import { runJavaScriptOCR, parseDocumentText } from './ocrEngine.js'
import { parseAdmitCardFields, initResultSession, fetchResultWithCaptcha, parseResultHtml } from './resultFetcher.js'
import { getDocsConfig, setDocsConfig, isDocsAccessible } from './docsConfig.js'
import { buildFillPlan } from './fillPlanBuilder.js'
import { signScopedToken, verifyScopedToken } from './fillTokens.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

const ALLOWED_ORIGINS = new Set(
  [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : []),
  ].filter(Boolean)
)

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true
  if (ALLOWED_ORIGINS.has(origin)) return true
  if (origin.startsWith('chrome-extension://')) return true
  return false
}

app.use(
  cors({
    origin: (origin, cb) => {
      if (isAllowedOrigin(origin)) return cb(null, true)
      return cb(new Error('Origin not allowed by CORS'))
    },
    credentials: true,
  })
)
app.use(express.json({ limit: '25mb' }))
app.use(express.urlencoded({ extended: true, limit: '25mb' }))

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Dishari Backend API', timestamp: new Date().toISOString() })
})

// Authentication: Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, phone, email, password } = req.body
    if (!fullName || !phone || !password) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    const citizenId = 'BD-USER-' + Math.floor(100 + Math.random() * 900)
    const existing = await pool.query('SELECT * FROM users WHERE phone = $1', [phone.trim()])
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'User with this phone number already exists' })
    }

    const result = await pool.query(
      `INSERT INTO users (full_name, phone, email, password_hash, citizen_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, full_name, phone, email, citizen_id, created_at`,
      [fullName.trim(), phone.trim(), email ? email.trim() : null, password, citizenId]
    )

    res.status(201).json({
      success: true,
      user: result.rows[0],
    })
  } catch (error) {
    console.error('Error in registration:', error)
    res.status(500).json({ error: 'Registration failed' })
  }
})

// Authentication: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password } = req.body
    if (!identifier) {
      return res.status(400).json({ error: 'Identifier is required' })
    }

    const trimmed = identifier.trim()
    const result = await pool.query(
      'SELECT * FROM users WHERE phone = $1 OR email = $1',
      [trimmed]
    )

    if (result.rows.length === 0) {
      // Auto-register user in DB so user has a real DB ID and foreign key constraints succeed
      const citizenId = 'BD-USER-' + Math.floor(100 + Math.random() * 900)
      const isEmail = trimmed.includes('@')
      const insertRes = await pool.query(
        `INSERT INTO users (full_name, phone, email, password_hash, citizen_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, full_name, phone, email, citizen_id`,
        [
          'নাগরিক',
          isEmail ? `+88017${Math.floor(10000000 + Math.random() * 90000000)}` : trimmed,
          isEmail ? trimmed : null,
          password || 'demo1234',
          citizenId,
        ]
      )
      return res.json({
        success: true,
        user: insertRes.rows[0],
      })
    }

    const user = result.rows[0]
    if (password && user.password_hash !== password) {
      return res.status(401).json({ error: 'Invalid password' })
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        full_name: user.full_name,
        phone: user.phone,
        email: user.email,
        citizen_id: user.citizen_id,
      },
    })
  } catch (error) {
    console.error('Error in login:', error)
    res.status(500).json({ error: 'Login failed' })
  }
})

// Get all services or filter by category/query
app.get('/api/services', async (req, res) => {
  try {
    const { category, q } = req.query
    let query = 'SELECT * FROM services WHERE 1=1'
    const params: any[] = []

    if (category && typeof category === 'string' && category !== 'all') {
      params.push(category)
      query += ` AND category = $${params.length}`
    }

    if (q && typeof q === 'string' && q.trim()) {
      params.push(`%${q.trim().toLowerCase()}%`)
      query += ` AND (LOWER(name_bn) LIKE $${params.length} OR LOWER(name_en) LIKE $${params.length})`
    }

    query += ' ORDER BY id ASC'

    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching services:', error)
    res.status(500).json({ error: 'Failed to fetch services from database' })
  }
})

// Get single service by slug
app.get('/api/services/:slug', async (req, res) => {
  try {
    const { slug } = req.params
    const result = await pool.query('SELECT * FROM services WHERE slug = $1', [slug])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' })
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error(`Error fetching service ${req.params.slug}:`, error)
    res.status(500).json({ error: 'Failed to fetch service detail' })
  }
})

// ─── DOCUMENT LOCKER ENDPOINTS ─────────────────────────────────────────────

function getDocumentSkeleton(docType?: string, fileName?: string): Record<string, any> {
  const titles: Record<string, string> = {
    educational_transcript: 'মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড - প্রবেশপত্র / সনদ',
    nid_front: 'গণপ্রজাতন্ত্রী বাংলাদেশ সরকার - জাতীয় পরিচয়পত্র',
    nid_back: 'জাতীয় পরিচয়পত্র (পেছনের পাতা)',
    birth_certificate: 'জন্ম ও মৃত্যু নিবন্ধন কার্যালয় - জন্ম নিবন্ধন সনদপত্র',
    tin_certificate: 'জাতীয় রাজস্ব বোর্ড (NBR) - ই-টিআইএন সনদপত্র',
    trade_license: 'সিটি কর্পোরেশন - ই-ট্রেড লাইসেন্স',
    citizenship_certificate: 'ইউনিয়ন পরিষদ / পৌরসভা - নাগরিকত্ব সনদ',
  }

  return {
    doc_title: titles[docType || ''] || 'নাগরিক সরকারি নথি',
    file_name: fileName || 'document.jpg',
    scanned_at: new Date().toISOString(),
    status: 'পর্যালোচনা ও তথ্য নিশ্চিতকরণ প্রয়োজন',
    verified_source: 'Manual Verification (Image text unreadable)',
  }
}

// AI OCR Document Scanning Endpoint (Mirrors Capture_image_info n8n workflow)
app.post('/api/documents/scan-ocr', async (req, res) => {
  try {
    const { imageBase64, mimeType, docType, fileName } = req.body

    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 data' })
    }

    // Clean base64 string if it contains prefix data:image/...;base64,
    let cleanBase64 = imageBase64
    let detectedMime = mimeType || 'image/jpeg'
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,')
      detectedMime = parts[0].replace('data:', '') || detectedMime
      cleanBase64 = parts[1]
    }

    // 1. Try external n8n webhook if N8N_OCR_WEBHOOK_URL is set
    if (process.env.N8N_OCR_WEBHOOK_URL) {
      try {
        const n8nRes = await fetch(process.env.N8N_OCR_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imagebase64: cleanBase64,
            mimeType: detectedMime,
            fileName: fileName || 'document.jpg',
          }),
        })
        if (n8nRes.ok) {
          const n8nJson = (await n8nRes.json()) as any
          if (n8nJson?.document) {
            return res.json({ success: true, document: n8nJson.document, source: 'n8n_workflow' })
          }
        }
      } catch (n8nErr) {
        console.warn('n8n webhook call failed or offline, falling back to direct AI engine:', n8nErr)
      }
    }

    // 2. Direct Gemini 3.5 Flash call if GEMINI_API_KEY is available
    const geminiKey = process.env.GEMINI_API_KEY
    if (geminiKey) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${geminiKey}`
        const promptText = `
Extract all text and details from this official citizen document / ID card / admit card / certificate (such as National ID, Admit Card, Birth Certificate, Trade License, or TIN).
Return ONLY a valid JSON object (without markdown code blocks, fences, or prose) with any detected fields:
{
  "doc_title": "Detected Title of Document",
  "full_name_bn": "Name in Bengali if present",
  "full_name_en": "Name in English if present",
  "id_number": "NID Number, Birth Reg Number, or ID Number",
  "roll": "Student Roll Number if admit card",
  "reg_no": "Registration Number if present",
  "board": "Education Board if present",
  "exam_name": "SSC / HSC / Exam name if present",
  "dob": "Date of Birth (DD/MM/YYYY)",
  "blood_group": "Blood Group if present",
  "father_name": "Father's Name",
  "mother_name": "Mother's Name",
  "address": "Full Address if present",
  "issue_date": "Issue Date if present"
}`
        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: promptText },
                  {
                    inline_data: {
                      mime_type: detectedMime,
                      data: cleanBase64,
                    },
                  },
                ],
              },
            ],
          }),
        })

        if (geminiRes.ok) {
          const geminiData = (await geminiRes.json()) as any
          const parts = geminiData.candidates?.[0]?.content?.parts || []
          const text = parts.map((p: any) => p.text || '').join('\n')

          if (text) {
            const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
            let jsonText = match ? match[1].trim() : text
            const start = jsonText.indexOf('{')
            const end = jsonText.lastIndexOf('}')
            if (start !== -1 && end !== -1) {
              jsonText = jsonText.substring(start, end + 1)
              const parsed = JSON.parse(jsonText)
              return res.json({ success: true, document: parsed, source: 'gemini-3.5-flash' })
            }
          }
        }
      } catch (aiErr) {
        console.warn('Gemini AI Vision call failed, switching to JavaScript OCR:', aiErr)
      }
    }

    // 3. Real JavaScript Vision OCR Engine (Tesseract.js)
    try {
      const imageBuffer = Buffer.from(cleanBase64, 'base64')
      const jsOcr = await runJavaScriptOCR(imageBuffer, docType)
      if (jsOcr.success && jsOcr.document) {
        return res.json({
          success: true,
          document: jsOcr.document,
          source: 'javascript_ocr',
          rawText: jsOcr.rawText,
        })
      }
    } catch (jsErr) {
      console.warn('JavaScript OCR engine error:', jsErr)
    }

    // 4. Clean Document Skeleton (no fake hardcoded personal info)
    const fallbackDoc = getDocumentSkeleton(docType || 'nid_front', fileName)
    return res.json({ success: true, document: fallbackDoc, source: 'document_skeleton' })
  } catch (error) {
    console.error('Error in scan-ocr endpoint:', error)
    res.status(500).json({ error: 'OCR processing failed' })
  }
})

// Get all documents for a citizen
app.get('/api/documents', async (req, res) => {
  try {
    const { userId } = req.query
    let query = `
      SELECT id, user_id, doc_type, file_name, file_size, mime_type, verified, extracted_meta, uploaded_at, file_data
      FROM documents
    `
    const params: any[] = []

    if (userId && !isNaN(Number(userId))) {
      params.push(Number(userId))
      query += ` WHERE user_id = $1`
    }

    query += ` ORDER BY uploaded_at DESC`
    const result = await pool.query(query, params)

    // Fallback: If requested user has 0 documents and was not user 1, check user 1 (sandbox/demo)
    if (result.rows.length === 0 && userId && Number(userId) !== 1) {
      const fallbackResult = await pool.query(
        `SELECT id, user_id, doc_type, file_name, file_size, mime_type, verified, extracted_meta, uploaded_at, file_data
         FROM documents WHERE user_id = 1 ORDER BY uploaded_at DESC`
      )
      if (fallbackResult.rows.length > 0) {
        return res.json(fallbackResult.rows)
      }
    }

    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching documents:', error)
    res.status(500).json({ error: 'Failed to fetch documents' })
  }
})

// Upload a document into Document Locker
app.post('/api/documents/upload', async (req, res) => {
  try {
    const { userId, docType, fileName, fileSize, mimeType, fileData, extractedMeta } = req.body

    if (!docType || !fileName || !fileData) {
      return res.status(400).json({ error: 'Missing required document fields' })
    }

    // Default to user ID 1 or ensure valid user ID
    let uid = userId ? Number(userId) : 1
    if (isNaN(uid) || uid <= 0) uid = 1

    // Ensure user row exists so foreign key constraint documents_user_id_fkey is satisfied
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [uid])
    if (userCheck.rows.length === 0) {
      const citizenId = 'BD-USER-' + uid
      await pool.query(
        `INSERT INTO users (id, full_name, phone, password_hash, citizen_id)
         VALUES ($1, 'নাগরিক', '+88017' || LPAD(($1::text), 8, '0'), 'demo1234', $2)
         ON CONFLICT (id) DO NOTHING`,
        [uid, citizenId]
      )
    }

    const result = await pool.query(
      `INSERT INTO documents (user_id, doc_type, file_name, file_size, mime_type, file_data, verified, extracted_meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, user_id, doc_type, file_name, file_size, mime_type, file_data, verified, extracted_meta, uploaded_at`,
      [
        uid,
        docType,
        fileName,
        Number(fileSize) || 0,
        mimeType || 'application/octet-stream',
        fileData,
        true,
        extractedMeta ? JSON.stringify(extractedMeta) : '{}',
      ]
    )

    // Auto-merge extracted OCR fields into citizen's structured profile_data (preserving manual edits)
    if (extractedMeta && typeof extractedMeta === 'object') {
      const mapped = mapOcrMetaToProfileFields(docType, extractedMeta)
      if (Object.keys(mapped).length > 0) {
        await pool.query(
          `UPDATE users
           SET profile_data = $1::jsonb || COALESCE(profile_data, '{}'::jsonb)
           WHERE id = $2`,
          [JSON.stringify(mapped), uid]
        )
      }
    }

    res.status(201).json({
      success: true,
      document: result.rows[0],
    })
  } catch (error) {
    console.error('Error uploading document:', error)
    res.status(500).json({ error: 'Document upload failed' })
  }
})

// Delete a document
app.delete('/api/documents/:id', async (req, res) => {
  try {
    const { id } = req.params
    await pool.query('DELETE FROM documents WHERE id = $1', [Number(id)])
    res.json({ success: true, message: 'Document deleted successfully' })
  } catch (error) {
    console.error('Error deleting document:', error)
    res.status(500).json({ error: 'Failed to delete document' })
  }
})

// ─── CITIZEN APPLICATION DOCKET ENDPOINTS ──────────────────────────────────

// Get applications for a citizen
app.get('/api/applications', async (req, res) => {
  try {
    const { userId } = req.query
    let query = 'SELECT * FROM applications'
    const params: any[] = []

    if (userId) {
      params.push(Number(userId))
      query += ' WHERE user_id = $1'
    }

    query += ' ORDER BY submitted_at DESC'
    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching applications:', error)
    res.status(500).json({ error: 'Failed to fetch applications' })
  }
})

// Create / prepare an application docket
app.post('/api/applications', async (req, res) => {
  try {
    const { userId, serviceSlug, serviceNameBn, serviceNameEn, applicantData, documentsAttached, officialPortalUrl } = req.body

    const docketId = 'BD-APP-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000)
    let uid = userId ? Number(userId) : 1
    if (isNaN(uid) || uid <= 0) uid = 1

    // Ensure user exists
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [uid])
    if (userCheck.rows.length === 0) {
      const citizenId = 'BD-USER-' + uid
      await pool.query(
        `INSERT INTO users (id, full_name, phone, password_hash, citizen_id)
         VALUES ($1, 'নাগরিক', '+88017' || LPAD(($1::text), 8, '0'), 'demo1234', $2)
         ON CONFLICT (id) DO NOTHING`,
        [uid, citizenId]
      )
    }

    const result = await pool.query(
      `INSERT INTO applications (docket_id, user_id, service_slug, service_name_bn, service_name_en, status, applicant_data, documents_attached, official_portal_url)
       VALUES ($1, $2, $3, $4, $5, 'ready', $6, $7, $8)
       RETURNING *`,
      [
        docketId,
        uid,
        serviceSlug,
        serviceNameBn,
        serviceNameEn,
        applicantData ? JSON.stringify(applicantData) : '{}',
        documentsAttached ? JSON.stringify(documentsAttached) : '[]',
        officialPortalUrl || null,
      ]
    )

    res.status(201).json({
      success: true,
      application: result.rows[0],
    })
  } catch (error) {
    console.error('Error creating application docket:', error)
    res.status(500).json({ error: 'Failed to create application docket' })
  }
})

// ─── CITIZEN DEADLINES & WELFARE RADAR ──────────────────────────────────────

app.get('/api/deadlines', (req, res) => {
  res.json([
    {
      id: 'tax-return-2026',
      title_bn: 'আয়কর রিটার্ন দাখিল সময়সীমা',
      title_en: 'Income Tax Return Filing Deadline',
      deadline: '2026-11-30',
      category: 'tax',
      urgency: 'high',
      description_bn: 'ব্যক্তিশ্রেণীর সকল করদাতাদের জন্য আয়কর রিটার্ন জমা দেওয়ার জাতীয় শেষ সময়।',
      description_en: 'National deadline for individual taxpayers to file annual tax returns.',
      required_docs: ['TIN Certificate', 'Salary Certificate / Bank Statement'],
      official_link: 'https://etaxnbr.gov.bd'
    },
    {
      id: 'pmet-scholarship-2026',
      title_bn: 'প্রধানমন্ত্রীর শিক্ষা সহায়তা ট্রাস্ট উপবৃত্তি',
      title_en: 'PM Education Assistance Trust Scholarship',
      deadline: '2026-12-15',
      category: 'education',
      urgency: 'medium',
      description_bn: 'মাধ্যমিক ও উচ্চ মাধ্যমিক পর্যায়ের অসচ্ছল মেধাবী শিক্ষার্থীদের আর্থিক সহায়তা প্রদান আবেদন।',
      description_en: 'Scholarship application for underprivileged students in secondary and higher secondary levels.',
      required_docs: ['Birth Certificate', 'Previous Academic Transcript', 'Headmaster Recommendation'],
      official_link: 'http://pmedu.gov.bd'
    },
    {
      id: 'widow-allowance-q4',
      title_bn: 'সমাজসেবা অধিদপ্তর বিধবা ও স্বামী নিগৃহীতা ভাতা তালিকা হালনাগাদ',
      title_en: 'Widow Allowance Beneficiary List Renewal',
      deadline: '2026-12-31',
      category: 'welfare',
      urgency: 'normal',
      description_bn: 'স্থানীয় ইউনিয়ন পরিষদের মাধ্যমে নতুন সুবিধাবোধীদের আবেদন যাচাই-বাছাই।',
      description_en: 'Union council verification for eligible social welfare allowance recipients.',
      required_docs: ['NID Copy', 'Husband Death Certificate', 'Nagorik Shonod'],
      official_link: 'https://dss.gov.bd'
    },
    {
      id: 'trade-license-renewal-2026',
      title_bn: 'পৌরসভা ও ইউনিয়ন ই-ট্রেড লাইসেন্স বার্ষিক নবায়ন',
      title_en: 'Annual Trade License Renewal',
      deadline: '2026-12-31',
      category: 'business',
      urgency: 'normal',
      description_bn: 'ব্যবসা প্রতিষ্ঠানের বার্ষিক ট্রেড লাইসেন্স নবায়নে অতিরিক্ত সারচার্জ এড়ানোর শেষ সুযোগ।',
      description_en: 'Renew business trade licenses to avoid late fee surcharges.',
      required_docs: ['Previous Year Trade License', 'Holding Tax Receipt', 'TIN Certificate'],
      official_link: 'https://etradelicense.gov.bd'
    }
  ])
})

// ─── RESULT FETCHER ENDPOINTS ──────────────────────────────────────────────

// Step 1: Scan admit card image → extract fields, start session, return CAPTCHA
app.post('/api/result/scan-admit-card', async (req, res) => {
  try {
    const imageBase64 = req.body.imageBase64 || req.body.image
    if (!imageBase64) {
      return res.status(400).json({ error: 'Missing imageBase64 in request body' })
    }

    // Clean base64 string
    let cleanBase64 = imageBase64
    let detectedMime = 'image/jpeg'
    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,')
      detectedMime = parts[0].replace('data:', '') || detectedMime
      cleanBase64 = parts[1]
    }

    // OCR pipeline: try Gemini first, fallback to Tesseract
    let ocrResult: any = null
    const geminiKey = process.env.GEMINI_API_KEY
    if (geminiKey) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${geminiKey}`
        const promptText = `Extract all text from this student admit card / educational document. Return ONLY valid JSON (no markdown) with any fields you find:
{
  "roll": "roll number",
  "reg_no": "registration number",
  "board": "education board name",
  "exam_name": "HSC or SSC or exam type",
  "exam_year": "year of exam",
  "group": "Science or Humanities or Commerce",
  "raw_text": "all extracted text"
}`
        const geminiRes = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: promptText },
                { inline_data: { mime_type: detectedMime, data: cleanBase64 } },
              ],
            }],
          }),
        })
        if (geminiRes.ok) {
          const geminiData = (await geminiRes.json()) as any
          const parts = geminiData.candidates?.[0]?.content?.parts || []
          const text = parts.map((p: any) => p.text || '').join('\n')
          if (text) {
            const match = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
            let jsonText = match ? match[1].trim() : text
            const start = jsonText.indexOf('{')
            const end = jsonText.lastIndexOf('}')
            if (start !== -1 && end !== -1) {
              jsonText = jsonText.substring(start, end + 1)
              const parsed = JSON.parse(jsonText)
              // Map exam_year into raw_text if present
              if (parsed.exam_year && !parsed.raw_text?.includes(parsed.exam_year)) {
                parsed.raw_text = (parsed.raw_text || '') + ' ' + parsed.exam_year
              }
              ocrResult = parsed
            }
          }
        }
      } catch (geminiErr) {
        console.warn('Gemini OCR failed for admit card scan, falling back:', geminiErr)
      }
    }

    // Fallback: Tesseract OCR
    if (!ocrResult) {
      const imageBuffer = Buffer.from(cleanBase64, 'base64')
      const jsOcr = await runJavaScriptOCR(imageBuffer, 'educational_transcript')
      ocrResult = jsOcr.document
    }

    // Parse admit card fields
    const scanResult = parseAdmitCardFields(ocrResult)

    // If we have roll + registration, initialize a session and fetch CAPTCHA
    const hasRequiredFields = !scanResult.missing.includes('roll') && !scanResult.missing.includes('registration')
    if (hasRequiredFields) {
      try {
        const sessionData = await initResultSession(scanResult.found)
        return res.json({
          scanResult,
          sessionId: sessionData.sessionId,
          captchaImage: sessionData.captchaImage,
          confirmedFields: sessionData.confirmedFields,
          readyToFetch: true,
        })
      } catch (sessionErr: any) {
        console.warn('Session init failed after scan:', sessionErr?.message)
        // Return scan result even if session init fails (site may be down)
        return res.json({
          scanResult,
          readyToFetch: false,
          sessionError: sessionErr?.message || 'Could not connect to result server',
        })
      }
    }

    // Missing fields — frontend will prompt user to fill them manually
    return res.json({
      scanResult,
      readyToFetch: false,
    })
  } catch (error: any) {
    console.error('Error in scan-admit-card:', error)
    res.status(500).json({ error: error?.message || 'Admit card scan failed' })
  }
})

// Step 2: Init session with complete fields (called after user fills missing fields manually)
app.post('/api/result/hsc/init', async (req, res) => {
  try {
    const { roll, registration, examYear, board, examType, group } = req.body
    if (!roll || !registration) {
      return res.status(400).json({ error: 'roll and registration are required' })
    }

    const fields = { roll, registration, examYear, board, examType, group }
    const sessionData = await initResultSession(fields)

    return res.json({
      success: true,
      sessionId: sessionData.sessionId,
      captchaImage: sessionData.captchaImage,
      confirmedFields: sessionData.confirmedFields,
    })
  } catch (error: any) {
    console.error('Error in /api/result/hsc/init:', error)
    res.status(502).json({ error: error?.message || 'Failed to initialize result session' })
  }
})

// Step 3: Fetch result with captcha answer
app.post('/api/result/hsc/fetch', async (req, res) => {
  try {
    const { sessionId, captchaAnswer, roll, registration, board, examYear, examType } = req.body
    if (!sessionId || !captchaAnswer) {
      return res.status(400).json({ error: 'sessionId and captchaAnswer are required' })
    }

    const overrides: any = {}
    if (roll) overrides.roll = String(roll).trim()
    if (registration) overrides.registration = String(registration).trim()
    if (board) overrides.board = String(board).trim()
    if (examYear) overrides.examYear = String(examYear).trim()
    if (examType) overrides.examType = String(examType).trim()

    const resultData = await fetchResultWithCaptcha(sessionId, captchaAnswer, overrides)
    return res.json({ success: true, result: resultData })
  } catch (error: any) {
    console.error('Error in /api/result/hsc/fetch:', error)
    res.status(500).json({ error: error?.message || 'Failed to fetch result' })
  }
})

// Step 4: Parse copied result sheet text or HTML table
app.post('/api/result/parse-sheet', (req, res) => {
  try {
    const { content, fields } = req.body
    if (!content) {
      return res.status(400).json({ error: 'content is required' })
    }
    const result = parseResultHtml(content, fields || {})
    return res.json({ success: true, result })
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to parse result sheet' })
  }
})

// ─── JONOBONDHU REAL AI CHAT ENDPOINT ───────────────────────────────────────
app.post('/api/chat/jonobondhu', async (req, res) => {
  try {
    const { message, lang } = req.body
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'message string is required' })
    }

    const isBn = lang === 'bn' || !/[a-zA-Z]{4,}/.test(message)
    const prompt = message.trim()

    // 1. Check if Gemini API key is configured in env
    const geminiKey = process.env.GEMINI_API_KEY
    if (geminiKey) {
      try {
        const systemPrompt = `You are Jonobondhu (জনবন্ধু), an empathetic, expert civic AI assistant for "Dishari (দিশারী) - Bangladesh Citizen Service Platform".
Your role is to guide Bangladeshi citizens through government services (NID corrections, e-Passport applications, Birth registration/BDRIS, HSC/SSC exam results, Driving licenses, Trade licenses, Citizen Locker, and civic deadlines).
Tone: Warm, highly knowledgeable, polite, respectful, and reassuring.
Language: Answer in ${isBn ? 'fluent, natural Bengali (বাংলা)' : 'clear, concise English'}.
Rules:
- Provide clear, actionable bullet points.
- If asked about HSC or exam results, explain that Dishari has an automatic admit card scanner where they can upload their admit card image to auto-detect Roll and Reg numbers and fetch results.
- Mention official portals: educationboardresults.gov.bd, services.nidw.gov.bd, epassport.gov.bd, bdris.gov.bd.
- Dishari's Citizen Locker safely stores digital certificates.`

        const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              { role: 'user', parts: [{ text: `${systemPrompt}\n\nCitizen message: ${prompt}` }] }
            ]
          })
        })

        if (gRes.ok) {
          const gData = await gRes.json() as any
          const reply = gData.candidates?.[0]?.content?.parts?.[0]?.text
          if (reply) {
            return res.json({ reply: reply.trim() })
          }
        }
      } catch (gErr) {
        console.warn('Gemini chat error, falling back to smart local intelligence:', gErr)
      }
    }

    // 2. Intelligent Grounded Conversational Response Engine
    const lower = prompt.toLowerCase()
    let reply = ''
    let navCard: any = null

    if (/hsc|ssc|result|admit|রেজাল্ট|ফলাফল|এডমিট|রোল|মার্কশিট/i.test(lower)) {
      reply = isBn
        ? 'আমি আপনার পরীক্ষার ফলাফল সংগ্রহে সম্পূর্ণ সহায়তা করতে পারি। আপনি চ্যাটের নিচ থেকে 📎 বোতাম চেপে আপনার এইচএসসি/এসএসসি অ্যাডমিট কার্ডের ছবি আপলোড করুন—দিশারীর অপটিক্যাল ক্যারেক্টার রিকগনিশন (OCR) স্বয়ংক্রিয়ভাবে রোল, রেজিস্ট্রেশন নম্বর এবং শিক্ষাবোর্ড শনাক্ত করে ফলাফল নিয়ে আসবে।'
        : 'I can help you fetch your examination results seamlessly! Simply click the 📎 attach button below and upload your HSC/SSC admit card. Dishari AI will extract your Roll, Registration, and Board to retrieve your marksheet.'
      navCard = {
        titleBn: 'এইচএসসি ফলাফল অনুসন্ধান ও লকার',
        titleEn: 'HSC Results & Locker',
        url: '/jonobondhu',
        breadcrumbBn: 'শিক্ষা > ফলাফল',
        breadcrumbEn: 'Education > Results'
      }
    } else if (/nid|এনআইডি|ভোটার|জাতীয় পরিচয়/i.test(lower)) {
      reply = isBn
        ? 'এনআইডি সংশোধন বা নতুন ভোটার নিবন্ধনের জন্য নির্বাচন কমিশনের পোর্টাল (services.nidw.gov.bd) প্রযোজ্য। দিশারীর মাধ্যমে আপনার অনলাইন আবেদন ডকেট তৈরি করতে পারেন এবং জন্মনিবন্ধন বা শিক্ষাগত সনদপত্র লকারে সংরক্ষণ করে দ্রুত আপলোড করতে পারেন।'
        : 'For NID corrections or new voter registration, you can use the Election Commission portal (services.nidw.gov.bd). Dishari assists by assembling your document docket with 1-click filing.'
      navCard = {
        titleBn: 'স্মার্ট এনআইডি সেবা',
        titleEn: 'Smart NID Services',
        url: '/services/nid-correction',
        breadcrumbBn: 'নাগরিক সেবা > এনআইডি',
        breadcrumbEn: 'Civil Services > NID'
      }
    } else if (/passport|পাসপোর্ট|ই-পাসপোর্ট/i.test(lower)) {
      reply = isBn
        ? 'ই-পাসপোর্টের জন্য epassport.gov.bd-তে আবেদন করতে হয়। সাধারণ পাসপোর্ট (৪৮ পৃষ্ঠা, ৫ বছর) ফি ৪,০২৫ টাকা এবং জরুরি ফি ৬,৩২৫ টাকা। প্রয়োজনীয় ডকুমেন্টস: এনআইডি/জন্মনিবন্ধন, পূর্বের পাসপোর্ট (থাকলে) এবং পেশাগত প্রমাণপত্র।'
        : 'For e-Passport, apply at epassport.gov.bd. Regular 48-page 5-year fee is BDT 4,025 and express is BDT 6,325. Requirements: NID/Birth certificate, old passport (if renewing), and occupation certificate.'
      navCard = {
        titleBn: 'ই-পাসপোর্ট ডকেট ও আবেদন সহায়িকা',
        titleEn: 'e-Passport Docket & Guide',
        url: '/services/e-passport',
        breadcrumbBn: 'পাসপোর্ট ও ভিসা > ই-পাসপোর্ট',
        breadcrumbEn: 'Passport & Visa > e-Passport'
      }
    } else if (/birth|জন্মনিবন্ধন|bdris|জন্ম সনদ/i.test(lower)) {
      reply = isBn
        ? 'জন্মনিবন্ধনের নতুন আবেদন বা ইংরেজি সংস্করণের জন্য BDRIS পোর্টালে (bdris.gov.bd) আবেদন করা যায়। হাসপাতালে জন্মের প্রত্যয়নপত্র, ইপিআই টিকা কার্ড ও পিতা-মাতার এনআইডি প্রয়োজন হয়।'
        : 'For birth registration, visit bdris.gov.bd. You will need hospital birth certificate, immunization card, and parents\' NID copies.'
      navCard = {
        titleBn: 'জন্ম ও মৃত্যু নিবন্ধন সহায়িকা',
        titleEn: 'Birth & Death Registration Guide',
        url: '/services/birth-registration',
        breadcrumbBn: 'নিবন্ধন > জন্মনিবন্ধন',
        breadcrumbEn: 'Registration > Birth'
      }
    } else if (/locker|লকার|ডকুমেন্ট|সংরক্ষণ/i.test(lower)) {
      reply = isBn
        ? 'দিশারী সিটিজেন লকারে আপনার এনআইডি, জন্ম সনদ, টিন সার্টিফিকেট এবং শিক্ষাগত মার্কশিট সম্পূর্ণ এনক্রিপ্টেড অবস্থায় সুরক্ষিত থাকে। যে কোনো সরকারি ফরম পূরণের সময় আপনি ১-ক্লিকে এগুলো স্বয়ংক্রিয়ভাবে সংযুক্ত করতে পারেন।'
        : 'Dishari Citizen Locker securely encrypts and stores your NID, Birth Certificate, TIN, and Marksheets. You can attach them to government application dockets with a single click.'
      navCard = {
        titleBn: 'নাগরিক ডকুমেন্ট লকার',
        titleEn: 'Citizen Document Locker',
        url: '/locker',
        breadcrumbBn: 'ড্যাশবোর্ড > লকার',
        breadcrumbEn: 'Dashboard > Locker'
      }
    } else {
      reply = isBn
        ? `আমি জনবন্ধু, আপনার নাগরিক ডিজিটাল বন্ধু। সরকারি সেবা, ফরম পূরণ, পাসপোর্ট, এনআইডি, জন্মনিবন্ধন কিংবা শিক্ষাবোর্ডের ফলাফল যাচাই—যেকোনো বিষয়ে আপনি আমাকে প্রশ্ন করতে পারেন বা আপনার ডকুমেন্ট আপলোড করতে পারেন।`
        : `I am Jonobondhu, your civic digital assistant. Ask me anything about government services, e-Passports, NID, birth registration, exam result fetching, or upload your document to get started.`
    }

    return res.json({ reply, navCard })
  } catch (chatErr: any) {
    console.error('Error in /api/chat/jonobondhu:', chatErr)
    res.status(500).json({ error: chatErr.message || 'Chat service error' })
  }
})

// ─── /docs Access Control API ──────────────────────────────────────────────

// GET /api/docs/config — public endpoint, returns visibility status + schedule
app.get('/api/docs/config', (req, res) => {
  const config = getDocsConfig()
  res.json({ ...config, isAccessible: isDocsAccessible() })
})

// PUT /api/docs/config — admin-only (simple secret key check via header)
app.put('/api/docs/config', (req, res) => {
  const adminKey = req.headers['x-admin-key']
  if (adminKey !== (process.env.DOCS_ADMIN_KEY || 'dishari-admin-2026')) {
    return res.status(403).json({ error: 'Forbidden' })
  }
  const { isPublic, startDate, endDate } = req.body
  setDocsConfig({ isPublic, startDate, endDate })
  res.json({ success: true, config: getDocsConfig() })
})

// GET /api/docs/stats — returns live stats from DB for /docs page
app.get('/api/docs/stats', async (req, res) => {
  try {
    const servicesCount = await pool.query('SELECT COUNT(*) FROM services')
    const usersCount = await pool.query('SELECT COUNT(*) FROM users')
    const docsCount = await pool.query('SELECT COUNT(*) FROM documents')
    const appsCount = await pool.query('SELECT COUNT(*) FROM applications')
    res.json({
      services: parseInt(servicesCount.rows[0].count),
      users: parseInt(usersCount.rows[0].count),
      documents: parseInt(docsCount.rows[0].count),
      applications: parseInt(appsCount.rows[0].count),
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    })
  } catch (err) {
    res.json({ services: 30, users: 0, documents: 0, applications: 0, uptime: 0, timestamp: new Date().toISOString() })
  }
})

// ─── AUTOFILL PLAN, SESSIONS & EVENTS ─────────────────────────────────────

function resolveAuthenticatedUserId(req: express.Request): number | null {
  const raw = req.headers['x-user-id'] ?? req.query.userId ?? req.body?.userId
  if (raw === undefined || raw === null || raw === '') return null
  const num = Number(raw)
  if (!Number.isInteger(num) || num <= 0) return null
  return num
}

function mapOcrMetaToProfileFields(docType: string, meta: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {}
  const set = (k: string, v: unknown) => {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim()
  }

  set('full_name_bn', meta.full_name_bn)
  set('full_name_en', meta.full_name_en)
  set('dob', meta.dob)
  set('blood_group', meta.blood_group)
  set('father_name_bn', meta.father_name || meta.father_name_bn)
  set('father_name_en', meta.father_name_en)
  set('mother_name_bn', meta.mother_name || meta.mother_name_bn)
  set('mother_name_en', meta.mother_name_en)
  set('address_bn', meta.address || meta.address_bn)
  set('reg_no', meta.reg_no)

  if (docType === 'nid_front' || docType === 'nid_back') {
    set('nid_number', meta.id_number || meta.nid_number)
  } else if (docType === 'birth_certificate') {
    set('br_number', meta.id_number || meta.br_number)
  } else if (docType === 'tin_certificate') {
    set('tin_number', meta.id_number || meta.tin_number)
  } else if (docType === 'educational_transcript') {
    const exam = String(meta.exam_name || '').toUpperCase()
    if (exam.includes('HSC')) {
      set('hsc_roll', meta.roll)
      set('hsc_board', meta.board)
    } else {
      set('ssc_roll', meta.roll)
      set('ssc_board', meta.board)
    }
  }
  return out
}

async function ensureCitizenRow(uid: number) {
  let userRes = await pool.query(
    'SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = $1',
    [uid]
  )
  if (userRes.rows.length > 0) return userRes.rows[0]

  // Fallback to demo citizen id=1 if present, otherwise auto-provision user row
  if (uid !== 1) {
    const demoRes = await pool.query(
      'SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = 1'
    )
    if (demoRes.rows.length > 0) return demoRes.rows[0]
  }

  const citizenId = `BD-USER-${uid}`
  const inserted = await pool.query(
    `INSERT INTO users (id, full_name, phone, password_hash, citizen_id)
     VALUES ($1, 'নাগরিক', '+88017' || LPAD(($1::text), 8, '0'), 'demo1234', $2)
     ON CONFLICT (id) DO UPDATE SET id = EXCLUDED.id
     RETURNING id, full_name, phone, email, citizen_id, profile_data`,
    [uid, citizenId]
  )
  return inserted.rows[0]
}

app.get('/api/locker/profile', async (req, res) => {
  try {
    const userId = resolveAuthenticatedUserId(req) ?? 1
    const userRow = await ensureCitizenRow(userId)

    const docsRes = await pool.query(
      'SELECT doc_type, extracted_meta FROM documents WHERE user_id = $1 ORDER BY uploaded_at ASC',
      [userRow.id]
    )

    let mergedFromDocs: Record<string, string> = {}
    for (const d of docsRes.rows) {
      if (d.extracted_meta && typeof d.extracted_meta === 'object') {
        mergedFromDocs = { ...mergedFromDocs, ...mapOcrMetaToProfileFields(d.doc_type, d.extracted_meta) }
      }
    }

    const savedProfile = (userRow.profile_data || {}) as Record<string, string>
    return res.json({
      userId: userRow.id,
      fields: { ...mergedFromDocs, ...savedProfile },
    })
  } catch (error) {
    console.error('Error fetching locker profile:', error)
    return res.status(500).json({ error: 'Failed to load locker profile' })
  }
})

app.put('/api/locker/profile', async (req, res) => {
  try {
    const userId = resolveAuthenticatedUserId(req) ?? 1
    const userRow = await ensureCitizenRow(userId)
    const incoming = (req.body?.fields && typeof req.body.fields === 'object' ? req.body.fields : {}) as Record<
      string,
      unknown
    >

    const sanitized: Record<string, string> = {}
    for (const [k, v] of Object.entries(incoming)) {
      if (typeof v === 'string') {
        sanitized[k] = v.trim()
      }
    }

    const updated = await pool.query(
      `UPDATE users
       SET profile_data = COALESCE(profile_data, '{}'::jsonb) || $1::jsonb
       WHERE id = $2
       RETURNING profile_data`,
      [JSON.stringify(sanitized), userRow.id]
    )

    return res.json({ ok: true, fields: updated.rows[0]?.profile_data || sanitized })
  } catch (error) {
    console.error('Error updating locker profile:', error)
    return res.status(500).json({ error: 'Failed to update locker profile' })
  }
})

async function handleBuildFillPlan(req: express.Request, res: express.Response) {
  try {
    const userId = resolveAuthenticatedUserId(req)
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const serviceSlug = Array.isArray(req.params.serviceSlug) ? req.params.serviceSlug[0] : req.params.serviceSlug
    const userRow = await ensureCitizenRow(userId)

    let docsRes = await pool.query(
      'SELECT id, user_id, doc_type, file_name, mime_type, extracted_meta FROM documents WHERE user_id = $1 ORDER BY uploaded_at DESC',
      [userRow.id]
    )
    if (docsRes.rows.length === 0 && userRow.id !== 1) {
      docsRes = await pool.query(
        'SELECT id, user_id, doc_type, file_name, mime_type, extracted_meta FROM documents WHERE user_id = 1 ORDER BY uploaded_at DESC'
      )
    }

    const overrides = (req.body && typeof req.body.overrides === 'object' ? req.body.overrides : {}) as Record<
      string,
      string
    >
    const apiBaseUrl = process.env.PUBLIC_API_URL || `${req.protocol}://${req.get('host')}`

    const plan = buildFillPlan({
      serviceSlug,
      user: userRow,
      documents: docsRes.rows,
      overrides,
      apiBaseUrl,
    })

    return res.json(plan)
  } catch (error) {
    console.error('Error building fill plan:', error)
    return res.status(500).json({ error: 'Failed to build fill plan' })
  }
}

app.get('/api/fill-plan/:serviceSlug', handleBuildFillPlan)
app.post('/api/fill-plan/:serviceSlug', handleBuildFillPlan)

app.get('/api/fill-files/:fileToken', async (req, res) => {
  try {
    const fileToken = Array.isArray(req.params.fileToken) ? req.params.fileToken[0] : req.params.fileToken
    const verified = verifyScopedToken(fileToken, 'fill_file')
    if (verified.valid === false) {
      return res.status(401).json({ error: verified.reason })
    }
    const { docId, userId } = verified.payload
    const docRes = await pool.query(
      'SELECT file_name, mime_type, file_data FROM documents WHERE id = $1 AND (user_id = $2 OR user_id = 1)',
      [docId, userId]
    )
    if (docRes.rows.length === 0) {
      return res.status(404).json({ error: 'Document not found' })
    }

    const doc = docRes.rows[0]
    let base64Str = String(doc.file_data || '')
    let mimeType = String(doc.mime_type || 'application/octet-stream')
    if (base64Str.includes(';base64,')) {
      const [prefix, dataPart] = base64Str.split(';base64,')
      mimeType = prefix.replace('data:', '') || mimeType
      base64Str = dataPart
    }

    const buf = Buffer.from(base64Str, 'base64')
    res.setHeader('Content-Type', mimeType)
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(doc.file_name || 'document')}"`)
    return res.send(buf)
  } catch (error) {
    console.error('Error serving signed fill file:', error)
    return res.status(500).json({ error: 'Failed to load document file' })
  }
})

app.post('/api/fill-sessions', async (req, res) => {
  try {
    const userId = resolveAuthenticatedUserId(req)
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' })
    }

    const { serviceSlug, serviceNameBn, serviceNameEn, officialPortalUrl, planSnapshot } = req.body
    if (!serviceSlug) {
      return res.status(400).json({ error: 'serviceSlug is required' })
    }

    const userRow = await ensureCitizenRow(userId)
    const effectiveUserId = userRow.id

    const taskId = 'FILL-' + crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()
    const docketId = 'BD-APP-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000)

    const appRes = await pool.query(
      `INSERT INTO applications (docket_id, user_id, service_slug, service_name_bn, service_name_en, status, fill_task_id, current_step, official_portal_url)
       VALUES ($1, $2, $3, $4, $5, 'documents_ready', $6, 1, $7)
       RETURNING id, docket_id`,
      [
        docketId,
        effectiveUserId,
        serviceSlug,
        serviceNameBn || 'জন্ম নিবন্ধন আবেদন',
        serviceNameEn || 'Birth Registration Application',
        taskId,
        officialPortalUrl || 'https://bdris.gov.bd/br/application',
      ]
    )

    const { token: fillToken, expiresAt } = signScopedToken(
      { scope: 'fill_session', userId: effectiveUserId, taskId, serviceSlug },
      900
    )

    await pool.query(
      `INSERT INTO fill_sessions (task_id, user_id, application_id, service_slug, status, current_step, plan_snapshot, expires_at)
       VALUES ($1, $2, $3, $4, 'documents_ready', 1, $5, $6)`,
      [taskId, effectiveUserId, appRes.rows[0].id, serviceSlug, JSON.stringify(planSnapshot || {}), expiresAt]
    )

    return res.status(201).json({
      taskId,
      fillToken,
      expiresAt,
      applicationId: appRes.rows[0].id,
      docketId: appRes.rows[0].docket_id,
    })
  } catch (error) {
    console.error('Error creating fill session:', error)
    return res.status(500).json({ error: 'Failed to create fill session' })
  }
})

app.post('/api/fill-sessions/:taskId/events', async (req, res) => {
  try {
    const origin = req.headers.origin
    if (origin && !isAllowedOrigin(origin)) {
      return res.status(403).json({ error: 'Origin not allowed' })
    }

    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
    const verified = verifyScopedToken(token, 'fill_session')
    if (verified.valid === false) {
      return res.status(401).json({ error: verified.reason })
    }

    const taskId = Array.isArray(req.params.taskId) ? req.params.taskId[0] : req.params.taskId
    if (verified.payload.taskId !== taskId) {
      return res.status(403).json({ error: 'Token does not match taskId' })
    }

    const { step, status, checkpoint, trackingNumber, messageBn, messageEn, filledCount, totalCount } = req.body
    if (!status) {
      return res.status(400).json({ error: 'status is required' })
    }

    await pool.query(
      `INSERT INTO fill_session_events (task_id, step, status, checkpoint, tracking_number, message_bn, message_en)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [taskId, step ?? null, status, checkpoint ?? null, trackingNumber ?? null, messageBn ?? null, messageEn ?? null]
    )

    const sessionRes = await pool.query(
      `UPDATE fill_sessions
       SET status = $1,
           current_step = COALESCE($2, current_step),
           checkpoint = $3,
           tracking_number = COALESCE($4, tracking_number),
           filled_count = COALESCE($5, filled_count),
           total_count = COALESCE($6, total_count),
           updated_at = CURRENT_TIMESTAMP
       WHERE task_id = $7
       RETURNING application_id`,
      [status, step ?? null, checkpoint ?? null, trackingNumber ?? null, filledCount ?? null, totalCount ?? null, taskId]
    )

    if (sessionRes.rows[0]?.application_id) {
      await pool.query(
        `UPDATE applications
         SET status = $1,
             current_step = COALESCE($2, current_step),
             checkpoint = $3,
             tracking_number = COALESCE($4, tracking_number),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5`,
        [status, step ?? null, checkpoint ?? null, trackingNumber ?? null, sessionRes.rows[0].application_id]
      )
    }

    return res.json({ ok: true, taskId, status })
  } catch (error) {
    console.error('Error recording fill session event:', error)
    return res.status(500).json({ error: 'Failed to record fill session event' })
  }
})

app.get('/api/fill-sessions/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params
    const sessionRes = await pool.query(
      'SELECT task_id, service_slug, status, current_step, checkpoint, tracking_number, filled_count, total_count, expires_at, updated_at FROM fill_sessions WHERE task_id = $1',
      [taskId]
    )
    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ error: 'Fill session not found' })
    }
    const eventsRes = await pool.query(
      'SELECT id, step, status, checkpoint, tracking_number, message_bn, message_en, created_at FROM fill_session_events WHERE task_id = $1 ORDER BY id ASC',
      [taskId]
    )
    return res.json({ session: sessionRes.rows[0], events: eventsRes.rows })
  } catch (error) {
    console.error('Error fetching fill session:', error)
    return res.status(500).json({ error: 'Failed to fetch fill session' })
  }
})

async function startServer() {
  await initDatabase()
  app.listen(PORT, () => {
    console.log(`🚀 Dishari Backend running on http://localhost:${PORT}`)
  })
}

startServer()

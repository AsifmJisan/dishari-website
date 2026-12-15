import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import crypto from 'crypto'
import { z } from 'zod'
import type { DbQueryable } from './auth/migration.js'
import { createAuthRouter, type AuthRouterOptions } from './auth/routes.js'
import { createSessionMiddleware } from './auth/sessions.js'
import { isOriginAllowed, loadAndValidateConfig, type ServerConfig } from './config/env.js'
import {
  createRateLimiter,
  csrfProtectionMiddleware,
  requestIdMiddleware,
  safeErrorHandler,
  structuredLoggerMiddleware,
} from './middleware/security.js'
import {
  ALLOWED_DOCUMENT_MIMES,
  decodeAndValidateUpload,
  encryptDocumentBytes,
  packEncryptedFileData,
  unpackEncryptedFileData,
} from './documents/storage.js'
import { recordAuditEvent } from './audit/auditLog.js'
import { invalidateOcrCacheByHash, runJavaScriptOCR } from './ocrEngine.js'
import {
  parseAdmitCardFields,
  parseResultHtml,
  initResultSession,
  fetchResultWithCaptcha,
  validateExamFields,
  type FetchLike as ResultFetchLike,
} from './resultFetcher.js'
import {
  lookupAdmitCardInLocker,
  normalizeSupportedExam,
} from './results/lockerLookup.js'
import {
  docsConfigUpdateSchema,
  getDocsConfig,
  isDocsAccessibleFromConfig,
  updateDocsConfig,
} from './docsConfig.js'
import { buildFillPlan, SUPPORTED_AUTOFILL_SERVICES } from './fillPlanBuilder.js'
import { signScopedToken, verifyScopedToken } from './fillTokens.js'
import { handleJonobondhuChat, MAX_USER_MESSAGE_CHARS } from './chat/handler.js'
import { handleExtensionAssistantChat, type ExtensionAssistantDeps } from './chat/assistantHandler.js'
import { checkChatRateLimit } from './chat/rateLimit.js'
import { streamChatResultAsSse } from './chat/stream.js'

const uploadDocumentSchema = z.object({
  docType: z.string().trim().min(1).max(60),
  fileName: z.string().trim().min(1).max(255),
  fileData: z.string().min(1),
  extractedMeta: z.record(z.string(), z.unknown()).optional(),
})

const scanOcrSchema = z.object({
  imageBase64: z.string().min(1),
  docType: z.string().trim().max(60).optional(),
  fileName: z.string().trim().max(255).optional(),
  externalOcrConsent: z.boolean().optional(),
})

const createApplicationSchema = z.object({
  serviceSlug: z.string().trim().min(1).max(100),
  serviceNameBn: z.string().trim().min(1).max(255),
  serviceNameEn: z.string().trim().min(1).max(255),
  applicantData: z.record(z.string(), z.unknown()).optional(),
  documentsAttached: z.array(z.unknown()).optional(),
  officialPortalUrl: z.string().url().startsWith('https://').optional().nullable(),
})

const lockerProfileUpdateSchema = z.object({
  fields: z.record(z.string(), z.string().max(500)),
})

const userProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(255).optional().nullable(),
})

const fillSessionCreateSchema = z.object({
  serviceSlug: z.string().trim().min(1).max(100),
  overrides: z.record(z.string(), z.string().max(500)).optional(),
})

const fillSessionEventSchema = z.object({
  step: z.number().int().min(0).max(50).optional().nullable(),
  status: z.enum([
    'created',
    'starting',
    'filling',
    'waiting_user',
    'needs_review',
    'completed',
    'cancelled',
    'error',
    'expired',
  ]),
  checkpoint: z.string().trim().max(50).optional().nullable(),
  trackingNumber: z.string().trim().max(100).optional().nullable(),
  messageBn: z.string().max(500).optional().nullable(),
  messageEn: z.string().max(500).optional().nullable(),
  filledCount: z.number().int().min(0).max(500).optional().nullable(),
  totalCount: z.number().int().min(0).max(500).optional().nullable(),
})

const hscInitSchema = z.object({
  roll: z.string().trim().min(1).max(20).optional(),
  registration: z.string().trim().max(24).optional(),
  examYear: z.string().trim().min(4).max(10).optional(),
  board: z.string().trim().min(2).max(40).optional(),
  examType: z.string().trim().min(2).max(20).optional(),
  group: z.string().trim().max(40).optional(),
})

const hscFetchSchema = z.object({
  sessionId: z.string().trim().min(8).max(128),
  captchaAnswer: z.string().trim().min(1).max(32),
  overrides: hscInitSchema.optional(),
  roll: z.string().trim().max(20).optional(),
  registration: z.string().trim().max(24).optional(),
  examYear: z.string().trim().max(10).optional(),
  board: z.string().trim().max(40).optional(),
  examType: z.string().trim().max(20).optional(),
  group: z.string().trim().max(40).optional(),
})

const lockerLookupSchema = z.object({
  examType: z.string().trim().min(2).max(30),
  documentId: z.number().int().positive().optional(),
})

const saveResultSchema = z.object({
  studentName: z.string().trim().min(1).max(150),
  roll: z.string().trim().min(4).max(20),
  registration: z.string().trim().max(24).optional().default(''),
  fatherName: z.string().trim().max(150).optional().default(''),
  motherName: z.string().trim().max(150).optional().default(''),
  group: z.string().trim().max(80).optional().default(''),
  institutionName: z.string().trim().max(200).optional(),
  gpa: z.number().min(0).max(5),
  grade: z.string().trim().min(1).max(10),
  resultStatus: z.enum(['passed', 'failed']),
  subjects: z.array(
    z.object({
      code: z.string().max(20),
      name: z.string().max(120),
      grade: z.string().max(10),
      gpa: z.number().min(0).max(5),
    })
  ).optional().default([]),
  board: z.string().trim().min(2).max(40),
  examYear: z.string().trim().min(4).max(10),
  examType: z.string().trim().min(2).max(20),
})

const OFFICIAL_DEADLINES = [
  {
    id: 'dl-tax-2026',
    title_bn: 'আয়কর রিটার্ন দাখিলের শেষ তারিখ (২০২৫-২৬ অর্থবছর)',
    title_en: 'Income Tax Return Filing Deadline (FY 2025-26)',
    category: 'tax',
    deadline_date: '2026-11-30',
    department_bn: 'জাতীয় রাজস্ব বোর্ড (NBR)',
    department_en: 'National Board of Revenue (NBR)',
    service_slug: 'tax-return',
    official_link: 'https://etaxnbr.gov.bd',
    priority: 'high',
    description_bn: 'ব্যক্তি শ্রেণীর করদাতাদের অনলাইনে ই-রিটার্ন দাখিলের সময়সীমা। জরিমানা এড়াতে নির্ধারিত তারিখের পূর্বেই জমা দিন।',
    description_en: 'Annual individual income tax e-Return deadline to avoid late filing penalties.',
  },
  {
    id: 'dl-pmeat-2026',
    title_bn: 'প্রধানমন্ত্রীর শিক্ষা সহায়তা ট্রাস্ট উপবৃত্তি আবেদন',
    title_en: 'PMEAT Education Stipend Application Window',
    category: 'education',
    deadline_date: '2026-06-30',
    department_bn: 'শিক্ষা মন্ত্রণালয় (PMEAT)',
    department_en: 'Ministry of Education (PMEAT)',
    service_slug: 'scholarship',
    official_link: 'https://pmeat.gov.bd',
    priority: 'medium',
    description_bn: 'স্নাতক ও সমমান পর্যায়ের অসচ্ছল ও মেধাবী শিক্ষার্থীদের বার্ষিক উপবৃত্তির অনলাইন আবেদন।',
    description_en: 'Online application for annual undergraduate & equivalent stipends.',
  },
  {
    id: 'dl-land-tax-2026',
    title_bn: 'অনলাইন ভূমি উন্নয়ন কর (খাজনা) পরিশোধ — বাংলা ১৪৩৩ সাল',
    title_en: 'Online Land Development Tax (Khajna) — Bangla Year 1433',
    category: 'land',
    deadline_date: '2026-06-15',
    department_bn: 'ভূমি মন্ত্রণালয় (land.gov.bd)',
    department_en: 'Ministry of Land (land.gov.bd)',
    service_slug: 'land-tax',
    official_link: 'https://ldtax.gov.bd',
    priority: 'high',
    description_bn: 'বার্ষিক ভূমি উন্নয়ন কর (খাজনা) অনলাইনে পরিশোধ করে ডিজিটাল দাখিলা সংগ্রহ করুন।',
    description_en: 'Pay annual land development tax online and collect digital Dakhila receipt.',
  },
  {
    id: 'dl-passport-renew-2026',
    title_bn: 'ই-পাসপোর্ট নবায়ন ও পুলিশ ভেরিফিকেশন আপডেট',
    title_en: 'e-Passport Renewal & Bio-Enrollment Slot',
    category: 'identity',
    deadline_date: '2026-08-31',
    department_bn: 'ইমিগ্রেশন ও পাসপোর্ট অধিদপ্তর (DIP)',
    department_en: 'Department of Immigration and Passports',
    service_slug: 'passport-renewal',
    official_link: 'https://www.epassport.gov.bd',
    priority: 'low',
    description_bn: 'পাসপোর্টের মেয়াদ ৬ মাসের কম থাকলে দ্রুত অনলাইনে রি-ইস্যু আবেদন সম্পন্ন করুন।',
    description_en: 'Apply for e-Passport renewal if less than 6 months validity remains.',
  },
]

function parsePositiveIntId(raw: unknown): number | null {
  const str = Array.isArray(raw) ? raw[0] : raw
  if (typeof str !== 'string' || !/^\d+$/.test(str)) return null
  const n = Number.parseInt(str, 10)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}

function mapOcrMetaToProfileFields(docType: string, meta: Record<string, any>): Record<string, string> {
  const out: Record<string, string> = {}
  const set = (k: string, v: unknown) => {
    if (typeof v === 'string' && v.trim()) out[k] = v.trim()
  }
  if (!meta || typeof meta !== 'object') return out

  if (docType === 'nid_front' || docType === 'nid_back') {
    set('full_name_bn', meta.full_name_bn)
    set('full_name_en', meta.full_name_en)
    set('dob', meta.dob)
    set('blood_group', meta.blood_group)
    set('nid_number', meta.id_number)
    set('father_name_bn', meta.father_name)
    set('mother_name_bn', meta.mother_name)
    set('address_bn', meta.address)
  } else if (docType === 'birth_certificate') {
    set('full_name_bn', meta.full_name_bn)
    set('full_name_en', meta.full_name_en)
    set('dob', meta.dob)
    set('gender', meta.gender)
    set('br_number', meta.id_number)
    set('father_name_bn', meta.father_name)
    set('mother_name_bn', meta.mother_name)
    set('address_bn', meta.address)
  } else if (docType === 'educational_transcript') {
    set('full_name_en', meta.candidate_name || meta.full_name_en)
    set('father_name_en', meta.father_name)
    set('mother_name_en', meta.mother_name)
    set('reg_no', meta.reg_no)
    const exam = String(meta.exam_name || '').toUpperCase()
    if (exam.includes('HSC')) {
      set('hsc_roll', meta.roll)
      set('hsc_board', meta.board)
      set('hsc_year', meta.exam_year)
    } else {
      set('ssc_roll', meta.roll)
      set('ssc_board', meta.board)
      set('ssc_year', meta.exam_year)
    }
  }
  return out
}

export interface CreateAppOptions {
  config?: ServerConfig
  authOptions?: AuthRouterOptions
  ocrRateLimitMax?: number
  uploadRateLimitMax?: number
  resultFetchImpl?: ResultFetchLike
  ocrRunner?: typeof runJavaScriptOCR
  assistantDeps?: ExtensionAssistantDeps
}

export function createApp(db: DbQueryable, options: CreateAppOptions = {}): express.Express {
  const config = options.config ?? loadAndValidateConfig()
  const app = express()

  if (config.isProduction) {
    app.set('trust proxy', 1)
  }

  app.use(requestIdMiddleware)
  app.use(structuredLoggerMiddleware)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  )
  app.use(
    cors({
      origin: (origin, cb) => {
        if (isOriginAllowed(origin, config.allowedOrigins, config.allowedExtensionIds, config.isProduction)) {
          return cb(null, true)
        }
        return cb(new Error('Origin not allowed by CORS'))
      },
      credentials: true,
    })
  )
  app.use(cookieParser())
  app.use(express.json({ limit: '1mb' }))
  app.use(express.urlencoded({ extended: true, limit: '1mb' }))
  app.use(csrfProtectionMiddleware)

  const largeUploadJson = express.json({ limit: '15mb' })
  const { attachSession, requireAuth, requireAdmin } = createSessionMiddleware(db)
  app.use(attachSession)

  const uploadLimiter = createRateLimiter({
    name: 'upload',
    windowMs: 15 * 60 * 1000,
    max: options.uploadRateLimitMax ?? 30,
  })

  const ocrLimiter = createRateLimiter({
    name: 'ocr',
    windowMs: 15 * 60 * 1000,
    max: options.ocrRateLimitMax ?? 20,
  })

  const adminLimiter = createRateLimiter({
    name: 'admin',
    windowMs: 15 * 60 * 1000,
    max: 60,
  })

  // ─── HEALTH & READINESS ────────────────────────────────────────────────────

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Dishari Backend API',
      timestamp: new Date().toISOString(),
    })
  })

  app.get('/api/ready', async (_req, res) => {
    try {
      await db.query('SELECT 1')
      return res.json({ status: 'ready', database: 'ok', timestamp: new Date().toISOString() })
    } catch {
      return res.status(503).json({ status: 'unavailable', database: 'error' })
    }
  })

  // ─── AUTHENTICATION ────────────────────────────────────────────────────────

  app.use(
    '/api/auth',
    createAuthRouter(db, {
      ...options.authOptions,
      getAdminKey: options.authOptions?.getAdminKey ?? (() => config.docsAdminKey),
    })
  )

  // ─── SERVICES (PUBLIC CATALOG) ─────────────────────────────────────────────

  app.get('/api/services', async (req, res) => {
    try {
      const { category, q } = req.query
      let query = 'SELECT * FROM services WHERE 1=1'
      const params: unknown[] = []

      if (typeof category === 'string' && category !== 'all' && category.trim()) {
        params.push(category.trim())
        query += ` AND category = $${params.length}`
      }

      if (typeof q === 'string' && q.trim()) {
        params.push(`%${q.trim().toLowerCase()}%`)
        query += ` AND (LOWER(name_bn) LIKE $${params.length} OR LOWER(name_en) LIKE $${params.length})`
      }

      query += ' ORDER BY pin_order ASC, id ASC'
      const result = await db.query(query, params)
      return res.json(result.rows)
    } catch {
      return res.status(500).json({ error: 'Failed to fetch services' })
    }
  })

  app.get('/api/services/:slug', async (req, res) => {
    try {
      const slug = String(req.params.slug || '').trim()
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
        return res.status(400).json({ error: 'Invalid service slug' })
      }
      const result = await db.query('SELECT * FROM services WHERE slug = $1', [slug])
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Service not found' })
      }
      return res.json(result.rows[0])
    } catch {
      return res.status(500).json({ error: 'Failed to fetch service details' })
    }
  })

  // ─── USER PROFILE (AUTHENTICATED) ──────────────────────────────────────────

  app.put('/api/users/me', requireAuth, async (req, res) => {
    try {
      const parsed = userProfileUpdateSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' })
      }
      const userId = req.auth!.userId
      const { fullName, email } = parsed.data
      const result = await db.query(
        `UPDATE users
         SET full_name = COALESCE($1, full_name),
             email = COALESCE($2, email),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING id, full_name, phone, email, citizen_id, role`,
        [fullName ?? null, email ? email.toLowerCase() : null, userId]
      )
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }
      return res.json({ success: true, user: result.rows[0] })
    } catch {
      return res.status(500).json({ error: 'Failed to update profile' })
    }
  })

  // ─── DOCUMENT LOCKER & OCR (AUTHENTICATED + STRICT OWNERSHIP) ──────────────

  app.post('/api/documents/scan-ocr', requireAuth, ocrLimiter.middleware, largeUploadJson, async (req, res) => {
    try {
      const parsed = scanOcrSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Valid imageBase64 payload is required' })
      }

      const validation = decodeAndValidateUpload(parsed.data.imageBase64)
      if (validation.ok === false) {
        return res.status(400).json({ error: validation.error })
      }

      if (validation.file.detectedMime === 'application/pdf') {
        return res.status(422).json({
          success: false,
          status: 'review_required',
          error: 'PDF OCR requires manual field verification. Please enter fields directly.',
        })
      }

      const docType = parsed.data.docType || 'unknown'
      const geminiKey = process.env.GEMINI_API_KEY?.trim()

      // External Gemini Vision OCR only when explicitly consented & configured
      if (geminiKey && parsed.data.externalOcrConsent === true) {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 15_000)
        try {
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            config.geminiOcrModel
          )}:generateContent`

          const prompt = `Extract visible Bangladeshi official document fields from this image as strict JSON with keys: doc_title, full_name_bn, full_name_en, id_number, dob, father_name, mother_name, blood_group, address, roll, reg_no, board, exam_name, exam_year. Return null for any unreadable field. Never invent data.`
          const geminiRes = await fetch(geminiUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: validation.file.detectedMime,
                        data: validation.file.buffer.toString('base64'),
                      },
                    },
                  ],
                },
              ],
              generationConfig: { temperature: 0.0, responseMimeType: 'application/json' },
            }),
            signal: controller.signal,
          })

          if (geminiRes.ok) {
            const gData = (await geminiRes.json()) as any
            const rawText = gData?.candidates?.[0]?.content?.parts?.[0]?.text
            if (typeof rawText === 'string') {
              const extracted = JSON.parse(rawText)
              if (extracted && typeof extracted === 'object') {
                return res.json({
                  success: true,
                  status: 'ocr_extracted',
                  requiresReview: true,
                  source: 'gemini-vision',
                  document: extracted,
                })
              }
            }
          }
        } catch {
          // Fall through to local Tesseract OCR
        } finally {
          clearTimeout(timer)
        }
      }

      // Local Tesseract.js OCR with fail-closed behavior
      const jsOcr = await runJavaScriptOCR(validation.file.buffer, docType)
      if (!jsOcr.success) {
        return res.status(422).json({
          success: false,
          status: 'review_required',
          error: 'Could not extract readable text from image. Please verify and enter fields manually.',
        })
      }

      return res.json({
        success: true,
        status: 'ocr_extracted',
        requiresReview: true,
        source: 'local-tesseract',
        cached: Boolean(jsOcr.cached),
        confidence: jsOcr.document.confidence ?? 0,
        processingMs: jsOcr.document.processing_ms,
        qualityWarnings: jsOcr.document.quality_warnings ?? [],
        fields: jsOcr.document.fields ?? {},
        document: jsOcr.document,
      })
    } catch {
      return res.status(500).json({
        success: false,
        status: 'error',
        error: 'OCR processing failed',
      })
    }
  })

  // List ONLY the authenticated user's documents — NEVER returns file_data, never cached!
  app.get('/api/documents', requireAuth, async (req, res) => {
    try {
      const userId = req.auth!.userId
      const result = await db.query(
        `SELECT id, user_id, doc_type, file_name, file_size, mime_type, status, verified, extracted_meta, uploaded_at, updated_at
         FROM documents
         WHERE user_id = $1 AND deleted_at IS NULL
         ORDER BY uploaded_at DESC`,
        [userId]
      )
      res.setHeader('Cache-Control', 'no-store, private')
      return res.json(result.rows)
    } catch {
      return res.status(500).json({ error: 'Failed to fetch documents' })
    }
  })

  app.post('/api/documents/upload', requireAuth, uploadLimiter.middleware, largeUploadJson, async (req, res) => {
    try {
      const parsed = uploadDocumentSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid document upload' })
      }

      const validation = decodeAndValidateUpload(parsed.data.fileData)
      if (validation.ok === false) {
        return res.status(400).json({ error: validation.error })
      }

      const userId = req.auth!.userId
      const encrypted = packEncryptedFileData(encryptDocumentBytes(validation.file.buffer))
      const safeDisplayName = parsed.data.fileName.replace(/[\r\n<>:"/\\|?*]+/g, '_').slice(0, 180)
      const status =
        parsed.data.extractedMeta && Object.keys(parsed.data.extractedMeta).length > 0
          ? 'ocr_extracted'
          : 'uploaded'

      const result = await db.query(
        `INSERT INTO documents (
           user_id, doc_type, file_name, storage_name, file_size, mime_type,
           file_data, sha256_hash, status, verified, extracted_meta
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, FALSE, $10)
         RETURNING id, user_id, doc_type, file_name, file_size, mime_type, status, verified, extracted_meta, uploaded_at`,
        [
          userId,
          parsed.data.docType,
          safeDisplayName,
          validation.file.generatedFileName,
          validation.file.byteSize,
          validation.file.detectedMime,
          encrypted,
          validation.file.sha256,
          status,
          JSON.stringify(parsed.data.extractedMeta ?? {}),
        ]
      )

      if (parsed.data.extractedMeta && Object.keys(parsed.data.extractedMeta).length > 0) {
        const mapped = mapOcrMetaToProfileFields(parsed.data.docType, parsed.data.extractedMeta)
        if (Object.keys(mapped).length > 0) {
          await db.query(
            `UPDATE users
             SET profile_data = $1::jsonb || COALESCE(profile_data, '{}'::jsonb),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2`,
            [JSON.stringify(mapped), userId]
          )
        }
      }

      await recordAuditEvent(db, {
        actorUserId: userId,
        actorRole: req.auth!.role,
        action: 'document.upload',
        resourceType: 'document',
        resourceId: result.rows[0]?.id,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: { mime: validation.file.detectedMime, bytes: validation.file.byteSize },
      })

      return res.status(201).json({
        success: true,
        document: result.rows[0],
      })
    } catch {
      return res.status(500).json({ error: 'Failed to upload document' })
    }
  })

  // Authenticated, owner-only decrypted document download with strict security headers
  app.get('/api/documents/:id/download', requireAuth, async (req, res) => {
    try {
      const docId = parsePositiveIntId(req.params.id)
      if (!docId) {
        return res.status(400).json({ error: 'Invalid document ID' })
      }
      const userId = req.auth!.userId
      const result = await db.query(
        `SELECT id, user_id, file_name, mime_type, file_data
         FROM documents
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
        [docId, userId]
      )
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found' })
      }
      const doc = result.rows[0]
      if (!ALLOWED_DOCUMENT_MIMES.has(doc.mime_type)) {
        return res.status(415).json({ error: 'Unsupported document content type' })
      }

      const rawBytes = unpackEncryptedFileData(doc.file_data)
      await recordAuditEvent(db, {
        actorUserId: userId,
        actorRole: req.auth!.role,
        action: 'document.download',
        resourceType: 'document',
        resourceId: docId,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      const safeName = String(doc.file_name || 'document').replace(/[^a-zA-Z0-9._-]/g, '_')
      res.setHeader('Content-Type', doc.mime_type)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
      res.setHeader('Cache-Control', 'no-store, private')
      return res.send(rawBytes)
    } catch {
      return res.status(500).json({ error: 'Failed to download document' })
    }
  })

  app.delete('/api/documents/:id', requireAuth, async (req, res) => {
    try {
      const docId = parsePositiveIntId(req.params.id)
      if (!docId) {
        return res.status(400).json({ error: 'Invalid document ID' })
      }
      const userId = req.auth!.userId
      const result = await db.query(
        'DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING id, sha256_hash',
        [docId, userId]
      )
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found' })
      }

      // Invalidate any in-memory OCR cache associated with the deleted document's content hash
      const deletedRow = result.rows[0]
      if (deletedRow?.sha256_hash) {
        invalidateOcrCacheByHash(deletedRow.sha256_hash)
      }

      await recordAuditEvent(db, {
        actorUserId: userId,
        actorRole: req.auth!.role,
        action: 'document.delete',
        resourceType: 'document',
        resourceId: docId,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
      })

      res.setHeader('Cache-Control', 'no-store, private')
      return res.json({ success: true, deletedId: docId })
    } catch {
      return res.status(500).json({ error: 'Failed to delete document' })
    }
  })

  // ─── APPLICATIONS (AUTHENTICATED + STRICT OWNERSHIP) ───────────────────────

  app.get('/api/applications', requireAuth, async (req, res) => {
    try {
      const userId = req.auth!.userId
      const result = await db.query(
        'SELECT * FROM applications WHERE user_id = $1 ORDER BY submitted_at DESC',
        [userId]
      )
      return res.json(result.rows)
    } catch {
      return res.status(500).json({ error: 'Failed to fetch applications' })
    }
  })

  app.post('/api/applications', requireAuth, async (req, res) => {
    try {
      const parsed = createApplicationSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application payload' })
      }

      const userId = req.auth!.userId
      const docketId =
        'BD-APP-' +
        new Date().getFullYear() +
        '-' +
        crypto.randomBytes(4).toString('hex').toUpperCase()

      const result = await db.query(
        `INSERT INTO applications (
           docket_id, user_id, service_slug, service_name_bn, service_name_en,
           status, applicant_data, documents_attached, official_portal_url
         )
         VALUES ($1, $2, $3, $4, $5, 'ready', $6, $7, $8)
         RETURNING *`,
        [
          docketId,
          userId,
          parsed.data.serviceSlug,
          parsed.data.serviceNameBn,
          parsed.data.serviceNameEn,
          JSON.stringify(parsed.data.applicantData ?? {}),
          JSON.stringify(parsed.data.documentsAttached ?? []),
          parsed.data.officialPortalUrl ?? null,
        ]
      )

      return res.status(201).json({
        success: true,
        application: result.rows[0],
      })
    } catch {
      return res.status(500).json({ error: 'Failed to create application docket' })
    }
  })

  // ─── DEADLINES (PUBLIC OFFICIAL LIST) ──────────────────────────────────────

  app.get('/api/deadlines', (_req, res) => {
    res.json(OFFICIAL_DEADLINES)
  })

  // ─── EXAM RESULT CHECKER & LOCKER INTEGRATION (AUTHENTICATED) ──────────────

  // Automatic Document Locker lookup for SSC / HSC / PSC / JSC Admit Cards
  app.post('/api/result/locker-lookup', requireAuth, ocrLimiter.middleware, async (req, res) => {
    try {
      const parsed = lockerLookupSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Valid examination type (SSC, HSC, PSC, or JSC) is required.' })
      }

      const normalizedExam = normalizeSupportedExam(parsed.data.examType)
      if (!normalizedExam) {
        return res.status(400).json({
          error: 'Unsupported examination type. Choose SSC, HSC, PSC, or JSC.',
        })
      }

      const lookup = await lookupAdmitCardInLocker(db, req.auth!.userId, normalizedExam, {
        documentId: parsed.data.documentId,
        ocrRunner: options.ocrRunner,
      })

      await recordAuditEvent(db, {
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: 'result.locker_lookup',
        resourceType: 'document',
        resourceId: lookup.status === 'found' ? lookup.document.id : null,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: { examType: normalizedExam, status: lookup.status },
      })

      if (lookup.status === 'not_found') {
        return res.json({
          success: true,
          status: 'not_found',
          examType: lookup.examType,
          messageEn: lookup.messageEn,
          messageBn: lookup.messageBn,
        })
      }

      if (lookup.status === 'multiple') {
        return res.json({
          success: true,
          status: 'multiple',
          examType: lookup.examType,
          candidates: lookup.candidates,
        })
      }

      if (!lookup.readyToFetch) {
        return res.json({
          success: true,
          status: 'incomplete_fields',
          examType: lookup.examType,
          document: lookup.document,
          foundFields: lookup.foundFields,
          missingFields: lookup.missingFields,
          usedCachedOcr: lookup.usedCachedOcr,
        })
      }

      // All required fields are present — initialize official portal CAPTCHA session automatically
      try {
        const sessionData = await initResultSession(
          lookup.foundFields,
          req.auth!.userId,
          options.resultFetchImpl
        )
        return res.json({
          success: true,
          status: 'ready',
          examType: lookup.examType,
          document: lookup.document,
          foundFields: sessionData.confirmedFields,
          missingFields: [],
          usedCachedOcr: lookup.usedCachedOcr,
          sessionId: sessionData.sessionId,
          captchaImage: sessionData.captchaImage,
        })
      } catch (sessionErr: any) {
        return res.json({
          success: true,
          status: 'provider_unavailable',
          examType: lookup.examType,
          document: lookup.document,
          foundFields: lookup.foundFields,
          missingFields: [],
          usedCachedOcr: lookup.usedCachedOcr,
          sessionError:
            sessionErr instanceof Error
              ? sessionErr.message
              : 'Official examination result portal is currently unavailable.',
        })
      }
    } catch {
      return res.status(500).json({ error: 'Failed to search Document Locker for Admit Card' })
    }
  })

  app.post('/api/result/scan-admit-card', requireAuth, ocrLimiter.middleware, largeUploadJson, async (req, res) => {
    try {
      const parsed = scanOcrSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Valid imageBase64 payload is required' })
      }

      const validation = decodeAndValidateUpload(parsed.data.imageBase64)
      if (validation.ok === false) {
        return res.status(400).json({ error: validation.error })
      }

      const ocrFn = options.ocrRunner ?? runJavaScriptOCR
      const jsOcr = await ocrFn(validation.file.buffer, 'educational_transcript')
      if (!jsOcr.success) {
        return res.status(422).json({
          success: false,
          error: 'Could not read admit card image. Please enter roll and registration manually.',
        })
      }

      const scanResult = parseAdmitCardFields({ ...jsOcr.document, raw_text: jsOcr.rawText })
      if (scanResult.missing.length > 0) {
        return res.json({
          success: true,
          readyToFetch: false,
          cached: Boolean(jsOcr.cached),
          scanResult,
          fields: scanResult,
        })
      }

      try {
        const sessionData = await initResultSession(
          scanResult.found,
          req.auth!.userId,
          options.resultFetchImpl
        )
        return res.json({
          success: true,
          readyToFetch: true,
          cached: Boolean(jsOcr.cached),
          scanResult,
          fields: scanResult,
          sessionId: sessionData.sessionId,
          captchaImage: sessionData.captchaImage,
        })
      } catch (sessionErr: any) {
        return res.json({
          success: true,
          readyToFetch: false,
          cached: Boolean(jsOcr.cached),
          scanResult,
          fields: scanResult,
          sessionError:
            sessionErr instanceof Error
              ? sessionErr.message
              : 'Official examination result portal is currently unavailable.',
        })
      }
    } catch {
      return res.status(500).json({ error: 'Failed to scan admit card' })
    }
  })

  app.post('/api/result/hsc/init', requireAuth, ocrLimiter.middleware, async (req, res) => {
    try {
      const parsed = hscInitSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid exam details' })
      }
      const fieldValidation = validateExamFields(parsed.data)
      if (fieldValidation.valid === false) {
        return res.status(400).json({ error: fieldValidation.error })
      }
      const sessionData = await initResultSession(
        fieldValidation.normalized,
        req.auth!.userId,
        options.resultFetchImpl
      )
      return res.json({ success: true, ...sessionData })
    } catch (error: any) {
      return res.status(502).json({
        error: error instanceof Error ? error.message : 'Failed to connect to official result portal',
      })
    }
  })

  app.post('/api/result/hsc/fetch', requireAuth, ocrLimiter.middleware, async (req, res) => {
    try {
      const parsed = hscFetchSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'sessionId and captchaAnswer are required' })
      }

      // Support both nested `overrides` and top-level fields (roll, registration, board, examYear, examType)
      const mergedOverrides = {
        ...(parsed.data.overrides || {}),
        ...(parsed.data.roll ? { roll: parsed.data.roll } : {}),
        ...(parsed.data.registration ? { registration: parsed.data.registration } : {}),
        ...(parsed.data.board ? { board: parsed.data.board } : {}),
        ...(parsed.data.examYear ? { examYear: parsed.data.examYear } : {}),
        ...(parsed.data.examType ? { examType: parsed.data.examType } : {}),
        ...(parsed.data.group ? { group: parsed.data.group } : {}),
      }

      const result = await fetchResultWithCaptcha(
        parsed.data.sessionId,
        parsed.data.captchaAnswer,
        req.auth!.userId,
        Object.keys(mergedOverrides).length > 0 ? mergedOverrides : undefined,
        options.resultFetchImpl
      )
      return res.json({ success: true, result })
    } catch (error: any) {
      return res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to fetch official result',
      })
    }
  })

  // Save a retrieved official exam result summary to the authenticated user's Locker
  app.post('/api/result/save', requireAuth, async (req, res) => {
    try {
      const parsed = saveResultSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'Invalid result payload' })
      }
      const userId = req.auth!.userId
      const jsonBytes = Buffer.from(JSON.stringify(parsed.data), 'utf8')
      const encrypted = packEncryptedFileData(encryptDocumentBytes(jsonBytes))
      const sha256 = crypto.createHash('sha256').update(jsonBytes).digest('hex')
      const safeName = `${parsed.data.examType.toUpperCase()}_Result_${parsed.data.roll}_${parsed.data.examYear}.json`

      const saved = await db.query(
        `INSERT INTO documents (
           user_id, doc_type, file_name, storage_name, file_size, mime_type,
           file_data, sha256_hash, status, verified, extracted_meta
         )
         VALUES ($1, 'exam_result', $2, $3, $4, 'application/json', $5, $6, 'user_confirmed', FALSE, $7)
         RETURNING id, user_id, doc_type, file_name, file_size, mime_type, status, verified, extracted_meta, uploaded_at`,
        [
          userId,
          safeName,
          `${crypto.randomUUID()}.json`,
          jsonBytes.length,
          encrypted,
          sha256,
          JSON.stringify(parsed.data),
        ]
      )
      return res.status(201).json({ success: true, document: saved.rows[0] })
    } catch {
      return res.status(500).json({ error: 'Failed to save exam result to locker' })
    }
  })

  app.post('/api/result/parse-sheet', requireAuth, async (req, res) => {
    try {
      const html = typeof req.body?.html === 'string' ? req.body.html : ''
      if (!html.trim()) {
        return res.status(400).json({ error: 'Result HTML is required' })
      }
      const result = parseResultHtml(html, {
        roll: typeof req.body?.roll === 'string' ? req.body.roll.trim() : undefined,
        registration: typeof req.body?.registration === 'string' ? req.body.registration.trim() : undefined,
        board: typeof req.body?.board === 'string' ? req.body.board.trim() : undefined,
        examYear: typeof req.body?.examYear === 'string' ? req.body.examYear.trim() : undefined,
        examType: typeof req.body?.examType === 'string' ? req.body.examType.trim() : undefined,
      })
      return res.json({ success: true, result })
    } catch (error: any) {
      return res.status(400).json({
        error: error instanceof Error ? error.message : 'Failed to parse result sheet',
      })
    }
  })

  // ─── EXTENSION ASSISTANT AI (AUTHENTICATED ONLY, NO PII LOGGING) ───────────

  app.post('/api/assistant/chat', requireAuth, async (req, res) => {
    try {
      const userId = req.auth!.userId
      const { message, history, lang, serviceSlug, snapshot } = req.body ?? {}
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message is required' })
      }
      if (message.length > MAX_USER_MESSAGE_CHARS) {
        return res.status(400).json({ error: `Message exceeds ${MAX_USER_MESSAGE_CHARS} characters` })
      }

      const rate = checkChatRateLimit(`assistant:user:${userId}`)
      if (!rate.allowed) {
        return res.status(429).json({
          error: 'Too many assistant requests. Please wait a moment.',
          retryAfterSec: rate.retryAfterSec,
        })
      }

      const result = await handleExtensionAssistantChat(
        {
          message,
          lang: lang === 'en' ? 'en' : 'bn',
          history: Array.isArray(history) ? history : [],
          serviceSlug: typeof serviceSlug === 'string' ? serviceSlug : null,
          snapshot,
          userId,
        },
        {
          queryFn: (sql, params) => db.query(sql, params),
          ...options.assistantDeps,
        }
      )

      // Audit log with zero PII (no message text, no snapshot text)
      await recordAuditEvent(db, {
        actorUserId: userId,
        actorRole: req.auth!.role,
        action: 'assistant.chat',
        resourceType: 'extension_assistant',
        resourceId: typeof serviceSlug === 'string' ? serviceSlug.slice(0, 64) : undefined,
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: {
          source: result.source,
          provider: result.provider,
          hasHighlight: Boolean(result.highlightRef),
        },
      })

      return res.json(result)
    } catch {
      return res.status(500).json({ error: 'Assistant request failed' })
    }
  })

  // ─── JONOBONDHU AI CHAT (VERIFIED SESSION ONLY) ────────────────────────────

  app.post('/api/chat/jonobondhu', async (req, res) => {
    try {
      const { message, history, lang, currentPath } = req.body ?? {}
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message is required' })
      }
      if (message.length > MAX_USER_MESSAGE_CHARS) {
        return res.status(400).json({ error: `Message exceeds ${MAX_USER_MESSAGE_CHARS} characters` })
      }

      const userId = req.auth?.userId ?? null
      const rateKey = userId !== null ? `user:${userId}` : `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`
      const rate = checkChatRateLimit(rateKey)
      if (!rate.allowed) {
        return res.status(429).json({
          error: 'Too many chat requests. Please wait a moment.',
          retryAfterSec: rate.retryAfterSec,
        })
      }

      const result = await handleJonobondhuChat({
        message,
        history: Array.isArray(history) ? history : [],
        lang: lang === 'en' ? 'en' : 'bn',
        currentPath: typeof currentPath === 'string' ? currentPath : undefined,
        userId,
      })
      return res.json(result)
    } catch {
      return res.status(500).json({ error: 'Chat request failed' })
    }
  })

  app.post('/api/chat/jonobondhu/stream', async (req, res) => {
    try {
      const { message, history, lang, currentPath } = req.body ?? {}
      if (typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message is required' })
      }
      if (message.length > MAX_USER_MESSAGE_CHARS) {
        return res.status(400).json({ error: `Message exceeds ${MAX_USER_MESSAGE_CHARS} characters` })
      }

      const userId = req.auth?.userId ?? null
      const rateKey = userId !== null ? `user:${userId}` : `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`
      const rate = checkChatRateLimit(rateKey)
      if (!rate.allowed) {
        return res.status(429).json({
          error: 'Too many chat requests. Please wait a moment.',
          retryAfterSec: rate.retryAfterSec,
        })
      }

      const result = await handleJonobondhuChat({
        message,
        history: Array.isArray(history) ? history : [],
        lang: lang === 'en' ? 'en' : 'bn',
        currentPath: typeof currentPath === 'string' ? currentPath : undefined,
        userId,
      })
      await streamChatResultAsSse(req, res, result)
    } catch {
      if (!res.headersSent) {
        return res.status(500).json({ error: 'Chat stream failed' })
      }
      res.end()
    }
  })

  // ─── DOCS & ADMIN APIS (PERSISTED + ADMIN SESSION REQUIRED) ────────────────

  app.get('/api/docs/config', async (_req, res) => {
    try {
      const cfg = await getDocsConfig(db)
      return res.json({ ...cfg, isAccessible: isDocsAccessibleFromConfig(cfg) })
    } catch {
      return res.status(503).json({ error: 'Unable to load docs configuration' })
    }
  })

  app.put('/api/docs/config', requireAdmin, adminLimiter.middleware, async (req, res) => {
    try {
      const parsed = docsConfigUpdateSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid docs configuration' })
      }

      const updated = await updateDocsConfig(db, parsed.data)
      await recordAuditEvent(db, {
        actorUserId: req.auth!.userId,
        actorRole: req.auth!.role,
        action: 'admin.docs_config.update',
        resourceType: 'docs_config',
        resourceId: '1',
        outcome: 'success',
        ipAddress: req.ip,
        requestId: req.requestId,
        metadata: { isPublic: updated.isPublic },
      })

      return res.json({
        success: true,
        config: { ...updated, isAccessible: isDocsAccessibleFromConfig(updated) },
      })
    } catch {
      return res.status(500).json({ error: 'Failed to update docs configuration' })
    }
  })

  app.get('/api/docs/stats', requireAdmin, adminLimiter.middleware, async (_req, res) => {
    try {
      const servicesCount = await db.query('SELECT COUNT(*) FROM services')
      const usersCount = await db.query('SELECT COUNT(*) FROM users')
      const docsCount = await db.query('SELECT COUNT(*) FROM documents WHERE deleted_at IS NULL')
      const appsCount = await db.query('SELECT COUNT(*) FROM applications')
      return res.json({
        services: parseInt(servicesCount.rows[0]?.count ?? '0', 10),
        users: parseInt(usersCount.rows[0]?.count ?? '0', 10),
        documents: parseInt(docsCount.rows[0]?.count ?? '0', 10),
        applications: parseInt(appsCount.rows[0]?.count ?? '0', 10),
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      })
    } catch {
      return res.status(503).json({ error: 'Database unavailable for stats' })
    }
  })

  // ─── LOCKER PROFILE & AUTOFILL PLANS / SESSIONS (STRICT OWNERSHIP) ─────────

  app.get('/api/locker/profile', requireAuth, async (req, res) => {
    try {
      const userId = req.auth!.userId
      const userRes = await db.query(
        'SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = $1',
        [userId]
      )
      if (userRes.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }
      const userRow = userRes.rows[0]
      const docsRes = await db.query(
        'SELECT doc_type, extracted_meta FROM documents WHERE user_id = $1 AND deleted_at IS NULL ORDER BY uploaded_at ASC',
        [userId]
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
    } catch {
      return res.status(500).json({ error: 'Failed to fetch locker profile' })
    }
  })

  app.put('/api/locker/profile', requireAuth, async (req, res) => {
    try {
      const parsed = lockerProfileUpdateSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: 'fields object is required' })
      }
      const userId = req.auth!.userId
      const cleaned: Record<string, string> = {}
      for (const [k, v] of Object.entries(parsed.data.fields)) {
        if (v.trim()) cleaned[k] = v.trim()
      }

      const updated = await db.query(
        `UPDATE users
         SET profile_data = COALESCE(profile_data, '{}'::jsonb) || $1::jsonb,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING id, profile_data`,
        [JSON.stringify(cleaned), userId]
      )
      if (updated.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }
      return res.json({ success: true, userId, fields: updated.rows[0].profile_data })
    } catch {
      return res.status(500).json({ error: 'Failed to update locker profile' })
    }
  })

  async function handleBuildFillPlan(req: express.Request, res: express.Response) {
    try {
      const serviceSlug = String(req.params.serviceSlug || '').trim()
      if (!SUPPORTED_AUTOFILL_SERVICES.has(serviceSlug)) {
        return res.status(400).json({
          error: `Autofill is not supported for service "${serviceSlug}"`,
          supportedServices: Array.from(SUPPORTED_AUTOFILL_SERVICES),
        })
      }

      const userId = req.auth!.userId
      const userRes = await db.query(
        'SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = $1',
        [userId]
      )
      if (userRes.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }

      const docsRes = await db.query(
        `SELECT id, user_id, doc_type, file_name, mime_type, extracted_meta
         FROM documents
         WHERE user_id = $1 AND deleted_at IS NULL
         ORDER BY uploaded_at DESC`,
        [userId]
      )

      const overrides =
        req.body && typeof req.body.overrides === 'object' && req.body.overrides !== null
          ? req.body.overrides
          : {}
      const apiBaseUrl = config.publicApiUrl || `http://localhost:${config.port}`

      const plan = buildFillPlan({
        serviceSlug,
        user: userRes.rows[0],
        documents: docsRes.rows,
        overrides,
        apiBaseUrl,
      })

      return res.json(plan)
    } catch {
      return res.status(500).json({ error: 'Failed to build autofill plan' })
    }
  }

  app.get('/api/fill-plans/:serviceSlug', requireAuth, handleBuildFillPlan)
  app.post('/api/fill-plans/:serviceSlug', requireAuth, handleBuildFillPlan)

  // Signed short-lived file download for extension autofill (STRICT owner match — NO user_id=1 fallback!)
  app.get('/api/fill-files/:fileToken', async (req, res) => {
    try {
      const fileToken = String(req.params.fileToken || '')
      const verified = verifyScopedToken(fileToken, 'fill_file')
      if (verified.valid === false || !verified.payload.docId) {
        return res.status(401).json({ error: verified.valid === false ? verified.reason : 'Invalid file token' })
      }

      const docRes = await db.query(
        `SELECT id, file_name, mime_type, file_data
         FROM documents
         WHERE id = $1 AND user_id = $2 AND deleted_at IS NULL`,
        [verified.payload.docId, verified.payload.userId]
      )
      if (docRes.rows.length === 0) {
        return res.status(404).json({ error: 'Document not found' })
      }

      const doc = docRes.rows[0]
      if (!ALLOWED_DOCUMENT_MIMES.has(doc.mime_type)) {
        return res.status(415).json({ error: 'Unsupported file type' })
      }

      const buf = unpackEncryptedFileData(doc.file_data)
      const safeName = String(doc.file_name || 'document').replace(/[^a-zA-Z0-9._-]/g, '_')
      res.setHeader('Content-Type', doc.mime_type)
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox")
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`)
      res.setHeader('Cache-Control', 'no-store, private')
      return res.send(buf)
    } catch {
      return res.status(500).json({ error: 'Failed to serve fill file' })
    }
  })

  app.post('/api/fill-sessions', requireAuth, async (req, res) => {
    try {
      const parsed = fillSessionCreateSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid fill session payload' })
      }
      const { serviceSlug, overrides } = parsed.data
      if (!SUPPORTED_AUTOFILL_SERVICES.has(serviceSlug)) {
        return res.status(400).json({ error: `Autofill is not supported for service "${serviceSlug}"` })
      }

      const userId = req.auth!.userId
      const userRes = await db.query(
        'SELECT id, full_name, phone, email, citizen_id, profile_data FROM users WHERE id = $1',
        [userId]
      )
      if (userRes.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' })
      }

      const docsRes = await db.query(
        `SELECT id, user_id, doc_type, file_name, mime_type, extracted_meta
         FROM documents
         WHERE user_id = $1 AND deleted_at IS NULL
         ORDER BY uploaded_at DESC`,
        [userId]
      )

      const apiBaseUrl = config.publicApiUrl || `http://localhost:${config.port}`
      const plan = buildFillPlan({
        serviceSlug,
        user: userRes.rows[0],
        documents: docsRes.rows,
        overrides: overrides ?? {},
        apiBaseUrl,
      })

      const taskId = `FILL-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
      const { token: fillToken, expiresAt } = signScopedToken(
        { scope: 'fill_session', userId, taskId, serviceSlug },
        900
      )

      const svcRes = await db.query(
        'SELECT name_bn, name_en, official_url FROM services WHERE slug = $1',
        [serviceSlug]
      )
      const svc = svcRes.rows[0] || {
        name_bn: serviceSlug,
        name_en: serviceSlug,
        official_url: null,
      }

      const docketId =
        'BD-APP-' +
        new Date().getFullYear() +
        '-' +
        crypto.randomBytes(4).toString('hex').toUpperCase()

      const appRes = await db.query(
        `INSERT INTO applications (
           docket_id, user_id, service_slug, service_name_bn, service_name_en,
           status, applicant_data, documents_attached, official_portal_url, fill_task_id
         )
         VALUES ($1, $2, $3, $4, $5, 'in_progress', $6, $7, $8, $9)
         RETURNING id, docket_id`,
        [
          docketId,
          userId,
          serviceSlug,
          svc.name_bn,
          svc.name_en,
          JSON.stringify(plan.values),
          JSON.stringify(plan.files.map((f) => f.fileName)),
          svc.official_url,
          taskId,
        ]
      )

      const applicationId = appRes.rows[0].id

      await db.query(
        `INSERT INTO fill_sessions (task_id, user_id, application_id, service_slug, status, total_count, plan_snapshot, expires_at)
         VALUES ($1, $2, $3, $4, 'created', $5, $6, $7)`,
        [taskId, userId, applicationId, serviceSlug, plan.coverage.total, JSON.stringify(plan.values), expiresAt]
      )

      return res.status(201).json({
        taskId,
        fillToken,
        expiresAt,
        applicationId,
        docketId: appRes.rows[0].docket_id,
      })
    } catch {
      return res.status(500).json({ error: 'Failed to create fill session' })
    }
  })

  app.post('/api/fill-sessions/:taskId/events', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || ''
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
      const verified = verifyScopedToken(token, 'fill_session')
      if (verified.valid === false) {
        return res.status(401).json({ error: verified.reason })
      }

      const taskId = String(req.params.taskId || '')
      if (verified.payload.taskId !== taskId) {
        return res.status(403).json({ error: 'Token does not match taskId' })
      }

      const parsed = fillSessionEventSchema.safeParse(req.body)
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event payload' })
      }

      const { step, status, checkpoint, trackingNumber, messageBn, messageEn, filledCount, totalCount } =
        parsed.data

      await db.query(
        `INSERT INTO fill_session_events (task_id, step, status, checkpoint, tracking_number, message_bn, message_en)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [taskId, step ?? null, status, checkpoint ?? null, trackingNumber ?? null, messageBn ?? null, messageEn ?? null]
      )

      const sessionRes = await db.query(
        `UPDATE fill_sessions
         SET status = $1,
             current_step = COALESCE($2, current_step),
             checkpoint = $3,
             tracking_number = COALESCE($4, tracking_number),
             filled_count = COALESCE($5, filled_count),
             total_count = COALESCE($6, total_count),
             updated_at = CURRENT_TIMESTAMP
         WHERE task_id = $7 AND user_id = $8
         RETURNING application_id`,
        [
          status,
          step ?? null,
          checkpoint ?? null,
          trackingNumber ?? null,
          filledCount ?? null,
          totalCount ?? null,
          taskId,
          verified.payload.userId,
        ]
      )

      if (sessionRes.rows[0]?.application_id) {
        await db.query(
          `UPDATE applications
           SET status = $1,
               current_step = COALESCE($2, current_step),
               checkpoint = $3,
               tracking_number = COALESCE($4, tracking_number),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $5 AND user_id = $6`,
          [
            status,
            step ?? null,
            checkpoint ?? null,
            trackingNumber ?? null,
            sessionRes.rows[0].application_id,
            verified.payload.userId,
          ]
        )
      }

      return res.json({ ok: true, taskId, status })
    } catch {
      return res.status(500).json({ error: 'Failed to record fill session event' })
    }
  })

  // Strictly requires authenticated owner OR scoped fill_session Bearer token
  app.get('/api/fill-sessions/:taskId', async (req, res) => {
    try {
      const taskId = String(req.params.taskId || '')
      let ownerUserId: number | null = req.auth?.userId ?? null

      if (ownerUserId === null) {
        const authHeader = req.headers.authorization || ''
        const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
        const verified = verifyScopedToken(token, 'fill_session')
        if (verified.valid === true && verified.payload.taskId === taskId) {
          ownerUserId = verified.payload.userId
        }
      }

      if (ownerUserId === null) {
        return res.status(401).json({ error: 'Authentication required' })
      }

      const sessionRes = await db.query(
        `SELECT task_id, service_slug, status, current_step, checkpoint, tracking_number, filled_count, total_count, expires_at, updated_at
         FROM fill_sessions
         WHERE task_id = $1 AND user_id = $2`,
        [taskId, ownerUserId]
      )
      if (sessionRes.rows.length === 0) {
        return res.status(404).json({ error: 'Fill session not found' })
      }

      const eventsRes = await db.query(
        'SELECT id, step, status, checkpoint, tracking_number, message_bn, message_en, created_at FROM fill_session_events WHERE task_id = $1 ORDER BY id ASC',
        [taskId]
      )
      return res.json({ session: sessionRes.rows[0], events: eventsRes.rows })
    } catch {
      return res.status(500).json({ error: 'Failed to fetch fill session' })
    }
  })

  app.use(safeErrorHandler)

  return app
}

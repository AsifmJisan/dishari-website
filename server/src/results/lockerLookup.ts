import type { DbQueryable } from '../auth/migration.js'
import { unpackEncryptedFileData } from '../documents/storage.js'
import { runJavaScriptOCR, type ParsedDocumentData } from '../ocrEngine.js'
import {
  normalizeBoardCode,
  normalizeExamCode,
  parseAdmitCardFields,
  type AdmitCardFields,
} from '../resultFetcher.js'

export type SupportedExamType = 'SSC' | 'HSC' | 'PSC' | 'JSC'

export const SUPPORTED_EXAM_TYPES = new Set<SupportedExamType>(['SSC', 'HSC', 'PSC', 'JSC'])

export interface LockerDocumentCandidate {
  id: number
  fileName: string
  docType: string
  examType: SupportedExamType
  uploadedAt: string
  roll?: string
  examYear?: string
  board?: string
}

export type LockerLookupResult =
  | {
      status: 'found'
      examType: SupportedExamType
      document: LockerDocumentCandidate
      foundFields: AdmitCardFields
      missingFields: string[]
      readyToFetch: boolean
      usedCachedOcr: boolean
    }
  | {
      status: 'multiple'
      examType: SupportedExamType
      candidates: LockerDocumentCandidate[]
    }
  | {
      status: 'not_found'
      examType: SupportedExamType
      messageEn: string
      messageBn: string
    }

const EXAM_NAME_BN: Record<SupportedExamType, string> = {
  SSC: 'এসএসসি (SSC)',
  HSC: 'এইচএসসি (HSC)',
  PSC: 'পিএসসি (PSC)',
  JSC: 'জেএসসি (JSC)',
}

export function normalizeSupportedExam(raw: string): SupportedExamType | null {
  const code = normalizeExamCode(raw)
  if (!code) return null
  const upper = code.toUpperCase()
  if (upper === 'SSC' || upper === 'HSC' || upper === 'PSC' || upper === 'JSC') {
    return upper
  }
  return null
}

/**
 * Strictly determines which examination an Admit Card / Educational document belongs to.
 * Returns null if the document is not an exam admit card or has an ambiguous/different exam type.
 * Never allows an SSC document to match HSC or vice versa.
 */
export function detectDocumentExamType(doc: {
  doc_type?: string | null
  file_name?: string | null
  extracted_meta?: Record<string, any> | null
}): SupportedExamType | null {
  const docType = String(doc.doc_type || '').toLowerCase()
  const meta = doc.extracted_meta && typeof doc.extracted_meta === 'object' ? doc.extracted_meta : {}

  // Never consider NID, birth certificate, passport, or saved exam_result as an Admit Card
  if (
    docType === 'nid_front' ||
    docType === 'nid_back' ||
    docType === 'birth_certificate' ||
    docType === 'passport' ||
    docType === 'exam_result' ||
    docType === 'tin_certificate'
  ) {
    return null
  }

  const haystacks = [
    String(meta.exam_type || ''),
    String(meta.exam_name || ''),
    String(meta.doc_title || ''),
    String(doc.file_name || ''),
    docType,
  ]

  const combined = haystacks.join(' ').toLowerCase()

  const matches: SupportedExamType[] = []
  if (/\bhsc\b|higher\s*secondary|এইচএসসি|উচ্চ\s*মাধ্যমিক/i.test(combined)) matches.push('HSC')
  if (/\bssc\b|secondary\s*school|এসএসসি|মাধ্যমিক/i.test(combined)) {
    // Avoid double-matching "Higher Secondary School" as SSC
    if (!/higher\s*secondary/i.test(combined) || /\bssc\b|এসএসসি/i.test(combined)) {
      matches.push('SSC')
    }
  }
  if (/\bjsc\b|junior\s*school|জেএসসি/i.test(combined)) matches.push('JSC')
  if (/\bpsc\b|\bpec\b|primary\s*education|পিএসসি|প্রাথমিক/i.test(combined)) matches.push('PSC')

  // If ambiguous (matches multiple exams), do not guess
  if (matches.length !== 1) return null
  return matches[0]
}

function extractFieldsFromMeta(
  meta: Record<string, any>,
  requestedExam: SupportedExamType
): { found: AdmitCardFields; missing: string[] } {
  const parsed: ParsedDocumentData = {
    roll: typeof meta.roll === 'string' ? meta.roll : undefined,
    reg_no: typeof meta.reg_no === 'string'
      ? meta.reg_no
      : typeof meta.registration === 'string'
        ? meta.registration
        : undefined,
    board: typeof meta.board === 'string' ? meta.board : undefined,
    exam_name: typeof meta.exam_name === 'string' ? meta.exam_name : requestedExam,
    exam_year: typeof meta.exam_year === 'string'
      ? meta.exam_year
      : typeof meta.examYear === 'string'
        ? meta.examYear
        : undefined,
    raw_text: typeof meta.raw_text === 'string' ? meta.raw_text : undefined,
  }

  const scan = parseAdmitCardFields(parsed)
  const found: AdmitCardFields = {
    ...scan.found,
    examType: requestedExam.toLowerCase(),
  }

  if (found.board) {
    found.board = normalizeBoardCode(found.board) ?? found.board.toLowerCase()
  }

  // Recompute exact required missing fields for the requested exam
  const missing: string[] = []
  if (!found.roll) missing.push('roll')
  if (requestedExam !== 'PSC' && !found.registration) missing.push('registration')
  if (!found.board) missing.push('board')
  if (!found.examYear) missing.push('examYear')

  return { found, missing }
}

/**
 * Searches ONLY the authenticated user's Document Locker for an Admit Card matching `requestedExam`.
 * Reuses cached `extracted_meta` when content hash has not changed; otherwise decrypts server-side
 * and runs cached/deduped OCR without exposing raw document data or other users' documents.
 */
export async function lookupAdmitCardInLocker(
  db: DbQueryable,
  userId: number,
  requestedExam: SupportedExamType,
  options: { documentId?: number; ocrRunner?: typeof runJavaScriptOCR } = {}
): Promise<LockerLookupResult> {
  const docsRes = await db.query(
    `SELECT id, user_id, doc_type, file_name, mime_type, file_data, sha256_hash, extracted_meta, uploaded_at
     FROM documents
     WHERE user_id = $1 AND deleted_at IS NULL
     ORDER BY uploaded_at DESC`,
    [userId]
  )

  const matchedRows = docsRes.rows.filter((row) => {
    if (options.documentId !== undefined && Number(row.id) !== options.documentId) {
      return false
    }
    const detected = detectDocumentExamType(row)
    return detected === requestedExam
  })

  if (matchedRows.length === 0) {
    return {
      status: 'not_found',
      examType: requestedExam,
      messageEn: `I couldn't find your ${requestedExam} Admit Card in your Document Locker. Please upload your ${requestedExam} Admit Card to continue.`,
      messageBn: `আপনার ডকুমেন্ট লকারে ${EXAM_NAME_BN[requestedExam]}-এর প্রবেশপত্র (Admit Card) খুঁজে পাওয়া যায়নি। চালিয়ে যেতে অনুগ্রহ করে আপনার ${requestedExam} অ্যাডমিট কার্ড আপলোড করুন।`,
    }
  }

  if (matchedRows.length > 1) {
    const candidates: LockerDocumentCandidate[] = matchedRows.map((row) => {
      const meta = row.extracted_meta && typeof row.extracted_meta === 'object' ? row.extracted_meta : {}
      return {
        id: Number(row.id),
        fileName: String(row.file_name),
        docType: String(row.doc_type),
        examType: requestedExam,
        uploadedAt: String(row.uploaded_at || ''),
        roll: typeof meta.roll === 'string' ? meta.roll : undefined,
        examYear: typeof meta.exam_year === 'string' ? meta.exam_year : typeof meta.examYear === 'string' ? meta.examYear : undefined,
        board: typeof meta.board === 'string' ? meta.board : undefined,
      }
    })
    return {
      status: 'multiple',
      examType: requestedExam,
      candidates,
    }
  }

  const row = matchedRows[0]
  let meta = row.extracted_meta && typeof row.extracted_meta === 'object' ? { ...row.extracted_meta } : {}
  const currentHash = typeof row.sha256_hash === 'string' ? row.sha256_hash : null
  const ocrMetaHash = typeof meta._ocr_sha256 === 'string' ? meta._ocr_sha256 : null

  let { found, missing } = extractFieldsFromMeta(meta, requestedExam)
  let usedCachedOcr = true

  // Run OCR ONLY if required fields are missing OR document content changed since last OCR
  const hashChanged = Boolean(currentHash && ocrMetaHash && currentHash !== ocrMetaHash)
  const needsOcr =
    (missing.length > 0 || hashChanged) &&
    typeof row.file_data === 'string' &&
    row.file_data.length > 0 &&
    typeof row.mime_type === 'string' &&
    row.mime_type.startsWith('image/')

  if (needsOcr) {
    try {
      const bytes = unpackEncryptedFileData(row.file_data)
      const ocrFn = options.ocrRunner ?? runJavaScriptOCR
      const ocrRes = await ocrFn(bytes, 'educational_transcript')
      usedCachedOcr = Boolean((ocrRes as { cached?: boolean }).cached)

      if (ocrRes.success && ocrRes.document) {
        meta = {
          ...meta,
          ...ocrRes.document,
          exam_name: requestedExam,
          _ocr_sha256: currentHash ?? undefined,
        }
        const refreshed = extractFieldsFromMeta(meta, requestedExam)
        found = refreshed.found
        missing = refreshed.missing

        // Persist updated OCR metadata back to DB so future lookups are instant
        await db
          .query(
            `UPDATE documents
             SET extracted_meta = $1::jsonb,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2 AND user_id = $3`,
            [JSON.stringify(meta), row.id, userId]
          )
          .catch(() => {})
      }
    } catch {
      // Fail closed: keep whatever valid fields were already present and ask user for missing ones
    }
  }

  return {
    status: 'found',
    examType: requestedExam,
    document: {
      id: Number(row.id),
      fileName: String(row.file_name),
      docType: String(row.doc_type),
      examType: requestedExam,
      uploadedAt: String(row.uploaded_at || ''),
      roll: found.roll,
      examYear: found.examYear,
      board: found.board,
    },
    foundFields: found,
    missingFields: missing,
    readyToFetch: missing.length === 0,
    usedCachedOcr,
  }
}

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import Tesseract from 'tesseract.js'
import {
  banglaDigitsToAscii,
  buildFieldExtraction,
  parseAndVerifyTd3Mrz,
  reconcilePassportWithMrz,
  validateBirthRegNumber,
  validateExamNumber,
  validateNidNumber,
  validatePassportNumber,
  type FieldExtraction,
} from './ocr/validators'

const OCR_CACHE_MAX_ENTRIES = 200
const OCR_CACHE_TTL_MS = 30 * 60 * 1000 // 30 minutes
const OCR_TIMEOUT_MS = 20_000 // 20s hard ceiling per OCR job

interface CachedOcrEntry {
  result: { success: boolean; document: ParsedDocumentData; rawText: string; error?: string }
  createdAt: number
}

const ocrCache = new Map<string, CachedOcrEntry>()
const inFlightOcr = new Map<
  string,
  Promise<{ success: boolean; document: ParsedDocumentData; rawText: string; cached?: boolean; error?: string }>
>()

// Reusable persistent worker pool (avoids reloading traineddata WASM on every scan)
const sharedWorkers = new Map<string, Promise<Tesseract.Worker | null>>()
const workerQueues = new Map<string, Promise<unknown>>()

export function clearOcrCache(): void {
  ocrCache.clear()
}

export function invalidateOcrCacheByHash(sha256Hash: string | null | undefined): number {
  if (!sha256Hash) return 0
  const prefix = `${sha256Hash}:`
  let removed = 0
  for (const key of ocrCache.keys()) {
    if (key.startsWith(prefix)) {
      ocrCache.delete(key)
      removed += 1
    }
  }
  return removed
}

export function getOcrCacheSize(): number {
  return ocrCache.size
}

export async function terminateSharedOcrWorkers(): Promise<void> {
  const entries = Array.from(sharedWorkers.entries())
  sharedWorkers.clear()
  for (const [, promise] of entries) {
    try {
      const worker = await promise
      if (worker) await worker.terminate().catch(() => {})
    } catch {
      // ignore
    }
  }
}

function getCachedOcr(key: string): CachedOcrEntry['result'] | null {
  const entry = ocrCache.get(key)
  if (!entry) return null
  if (Date.now() - entry.createdAt > OCR_CACHE_TTL_MS) {
    ocrCache.delete(key)
    return null
  }
  return entry.result
}

function setCachedOcr(key: string, result: CachedOcrEntry['result']): void {
  if (ocrCache.size >= OCR_CACHE_MAX_ENTRIES) {
    const oldest = ocrCache.keys().next().value
    if (oldest !== undefined) ocrCache.delete(oldest)
  }
  ocrCache.set(key, { result, createdAt: Date.now() })
}

async function recognizeWithSharedWorker(
  languages: string[],
  localDir: string | undefined,
  imageBuffer: Buffer
): Promise<{ text: string; confidence: number } | null> {
  const poolKey = languages.join('+')

  const runJob = async (): Promise<{ text: string; confidence: number } | null> => {
    let workerPromise = sharedWorkers.get(poolKey)
    if (!workerPromise) {
      workerPromise = createSafeWorker(languages, localDir)
      sharedWorkers.set(poolKey, workerPromise)
    }

    const worker = await workerPromise
    if (!worker) {
      sharedWorkers.delete(poolKey)
      return null
    }

    try {
      const recognition = worker.recognize(imageBuffer)
      const timeout = new Promise<never>((_, reject) => {
        const t = setTimeout(() => reject(new Error('OCR recognition timed out')), OCR_TIMEOUT_MS)
        if (typeof t.unref === 'function') t.unref()
      })
      const res = await Promise.race([recognition, timeout])
      return { text: res.data.text || '', confidence: res.data.confidence || 0 }
    } catch (err) {
      // Reset broken/timed-out worker so next request starts clean
      sharedWorkers.delete(poolKey)
      await worker.terminate().catch(() => {})
      throw err
    }
  }

  // Serialize calls per worker so concurrent requests don't race on a single Tesseract worker
  const prev = workerQueues.get(poolKey) ?? Promise.resolve()
  const next = prev.then(runJob, runJob)
  workerQueues.set(
    poolKey,
    next.catch(() => {})
  )
  return next
}

function findLocalTessDataDir(): string | undefined {
  const candidates = [
    typeof __dirname !== 'undefined' ? path.resolve(__dirname, '..') : '',
    typeof __dirname !== 'undefined' ? path.resolve(__dirname, '../..') : '',
    typeof __dirname !== 'undefined' ? __dirname : '',
    path.resolve(process.cwd(), 'server'),
    path.resolve(process.cwd()),
    '/opt/render/project/src/server',
    '/opt/render/project/src',
  ].filter(Boolean)

  for (const dir of candidates) {
    try {
      if (fs.existsSync(path.join(dir, 'eng.traineddata'))) {
        return dir
      }
    } catch {
      // ignore
    }
  }
  return undefined
}

async function createSafeWorker(
  languages: string | string[],
  localDir: string | undefined
): Promise<Tesseract.Worker | null> {
  try {
    const options: any = {
      logger: () => {},
    }
    if (localDir) {
      options.langPath = localDir
      options.gzip = false
    }
    const worker = await Tesseract.createWorker(languages, 1, options)
    return worker
  } catch (err) {
    console.warn(`Tesseract worker initialization failed for [${languages}]:`, err)
    if (localDir) {
      try {
        const fallbackWorker = await Tesseract.createWorker(languages, 1, { logger: () => {} })
        return fallbackWorker
      } catch (fbErr) {
        console.warn(`Tesseract CDN fallback also failed:`, fbErr)
      }
    }
    return null
  }
}

export interface ParsedDocumentData {
  doc_title?: string
  full_name_bn?: string
  full_name_en?: string
  candidate_name?: string
  id_number?: string
  nid_number?: string
  passport_number?: string
  br_number?: string
  nationality?: string
  mrz_line1?: string
  mrz_line2?: string
  mrz_valid?: boolean
  mrz_mismatches?: string[]
  roll?: string
  reg_no?: string
  board?: string
  exam_name?: string
  exam_year?: string
  passing_year?: string
  institution?: string
  dob?: string
  blood_group?: string
  gender?: string
  father_name?: string
  mother_name?: string
  address?: string
  business_name?: string
  owner_name?: string
  taxpayer_name?: string
  assessment_zone?: string
  issue_date?: string
  registration_date?: string
  valid_till?: string
  status?: string
  raw_text?: string
  verified_source?: string
  confidence?: number
  fields?: Record<string, FieldExtraction>
  quality_warnings?: string[]
  preprocessing_strategy?: string
  processing_ms?: number
}

export function normalizeDigits(str: string): string {
  return banglaDigitsToAscii(str)
}

/**
 * Parses raw text extracted by OCR into structured citizen document fields.
 * Every field is derived strictly from the text found in the image — never fabricated.
 * Includes field-specific format validation, ICAO 9303 MRZ verification, and per-field confidence.
 */
export function parseDocumentText(
  rawText: string,
  preferredDocType?: string,
  baseConfidence = 80
): ParsedDocumentData {
  const cleanRaw = (rawText || '').trim()
  const normalizedText = normalizeDigits(cleanRaw)
  const lowerText = cleanRaw.toLowerCase()
  const baseConfNorm = Math.max(0, Math.min(1, baseConfidence / 100))

  const fields: Record<string, FieldExtraction> = {}
  const result: ParsedDocumentData = {
    raw_text: cleanRaw.slice(0, 1500),
    verified_source: 'JavaScript Vision OCR (Tesseract)',
    fields,
  }

  // Check for ICAO 9303 TD3 Passport MRZ early
  const mrz = parseAndVerifyTd3Mrz(cleanRaw)
  const isPassportDoc =
    preferredDocType === 'passport' ||
    Boolean(mrz?.detected) ||
    /\bpassport\b/i.test(cleanRaw) ||
    cleanRaw.includes('পাসপোর্ট') ||
    /P<[A-Z]{3}/.test(cleanRaw)

  // 1. Determine Document Title & Type
  if (isPassportDoc) {
    result.doc_title = 'বাংলাদেশ পাসপোর্ট / ই-পাসপোর্ট (Bangladesh Passport)'
  } else if (
    lowerText.includes('birth registration') ||
    lowerText.includes('birth and death') ||
    lowerText.includes('registrar general') ||
    cleanRaw.includes('জন্ম নিবন্ধন') ||
    cleanRaw.includes('জন্ম ও মৃত্যু') ||
    lowerText.includes('bdris')
  ) {
    result.doc_title = 'জন্ম নিবন্ধন সনদপত্র (Birth Registration Certificate)'
  } else if (
    lowerText.includes('admit') ||
    lowerText.includes('intermediate') ||
    cleanRaw.includes('প্রবেশপত্র') ||
    lowerText.includes('examination -') ||
    cleanRaw.includes('শিক্ষা বোর্ড')
  ) {
    result.doc_title = 'মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড - প্রবেশপত্র / সনদ'
  } else if (
    lowerText.includes('national id') ||
    cleanRaw.includes('জাতীয় পরিচয়') ||
    lowerText.includes('election commission') ||
    cleanRaw.includes('নির্বাচন কমিশন') ||
    lowerText.includes('nid no') ||
    (lowerText.includes('government of') && lowerText.includes('bangladesh') && !lowerText.includes('birth'))
  ) {
    result.doc_title =
      preferredDocType === 'nid_back'
        ? 'জাতীয় পরিচয়পত্র (পেছনের পাতা)'
        : 'জাতীয় পরিচয়পত্র (National ID Card)'
  } else if (
    lowerText.includes('tin') ||
    cleanRaw.includes('টিআইএন') ||
    lowerText.includes('taxes zone') ||
    cleanRaw.includes('জাতীয় রাজস্ব')
  ) {
    result.doc_title = 'জাতীয় রাজস্ব বোর্ড (NBR) - ই-টিআইএন সনদপত্র'
  } else if (
    lowerText.includes('trade license') ||
    cleanRaw.includes('ট্রেড লাইসেন্স') ||
    lowerText.includes('city corporation') ||
    cleanRaw.includes('সিটি কর্পোরেশন')
  ) {
    result.doc_title = 'সিটি কর্পোরেশন / পৌরসভা - ই-ট্রেড লাইসেন্স'
  } else if (preferredDocType === 'nid_front') {
    result.doc_title = 'জাতীয় পরিচয়পত্র (National ID Card)'
  } else if (preferredDocType === 'birth_certificate') {
    result.doc_title = 'জন্ম নিবন্ধন সনদপত্র (Birth Registration Certificate)'
  } else if (preferredDocType === 'educational_transcript') {
    result.doc_title = 'মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড - প্রবেশপত্র / সনদ'
  } else if (cleanRaw.length > 0) {
    result.doc_title = 'নাগরিক সরকারি নথি (Citizen Document)'
  }

  // 2. Passport / ID / NID / Birth Reg / TIN Extraction with Strict Format Validation
  let primaryIdValid = false
  let primaryIdHasConflict = false

  if (isPassportDoc) {
    // Visual Passport Number extraction (label-anchored first, then standalone BD format)
    const passportLabelMatch = cleanRaw.match(
      /(?:Passport\s*(?:No\.?|Number)?|পাসপোর্ট\s*(?:নং|নম্বর)?)[:\s.\-]+([A-Z0-9OoIl|SsBb]{1,2}\s*[0-9OoIl|SsBb]{7,8})/i
    )
    const standalonePassportMatch = cleanRaw.match(/\b([A-Z]{1,2}\d{7,8})\b/)
    const rawVisualPassport = passportLabelMatch?.[1] || standalonePassportMatch?.[1]

    if (rawVisualPassport) {
      const check = validatePassportNumber(rawVisualPassport)
      result.passport_number = check.normalized
      result.id_number = check.normalized
      primaryIdValid = check.valid
      fields.passport_number = buildFieldExtraction({
        value: check.normalized,
        rawValue: check.rawValue,
        confidence: check.corrected ? Math.min(baseConfNorm, 0.8) : baseConfNorm,
        formatValid: check.valid,
        warnings: check.warnings,
      })
    }

    // Nationality
    const natMatch = cleanRaw.match(/(?:Nationality|জাতীয়তা)[:\s.\-]+([A-Za-z\u0980-\u09FF]{3,25})/i)
    if (natMatch?.[1]) {
      result.nationality = natMatch[1].trim().toUpperCase()
      fields.nationality = buildFieldExtraction({
        value: result.nationality,
        confidence: baseConfNorm,
        formatValid: true,
      })
    }

    // Expiry Date (Valid Till)
    const expiryMatch = normalizedText.match(
      /(?:Date\s*of\s*Expiry|Expiry\s*Date|Valid\s*Till|মেয়াদ\s*(?:উত্তীর্ণের\s*)?তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2})/i
    )
    if (expiryMatch?.[1]) {
      result.valid_till = expiryMatch[1].trim()
      fields.valid_till = buildFieldExtraction({
        value: result.valid_till,
        confidence: baseConfNorm,
        formatValid: true,
      })
    }

    // MRZ metadata & reconciliation (applied below after visual Name/DOB/Sex are parsed as well)
    if (mrz?.detected) {
      result.mrz_line1 = mrz.line1
      result.mrz_line2 = mrz.line2
      result.mrz_valid = mrz.allChecksValid
      if (!result.passport_number && mrz.passportNumber) {
        const check = validatePassportNumber(mrz.passportNumber)
        result.passport_number = check.normalized
        result.id_number = check.normalized
        primaryIdValid = check.valid && mrz.passportNumberCheckValid
        const warnings = [...check.warnings]
        if (!mrz.passportNumberCheckValid) {
          warnings.push('MRZ passport number check digit failed — manual verification required.')
        }
        fields.passport_number = buildFieldExtraction({
          value: check.normalized,
          rawValue: mrz.passportNumber,
          confidence: mrz.passportNumberCheckValid ? Math.max(baseConfNorm, 0.9) : Math.min(baseConfNorm, 0.6),
          formatValid: check.valid && mrz.passportNumberCheckValid,
          warnings,
        })
      }
      if (!result.nationality && mrz.nationality) {
        result.nationality = mrz.nationality
        fields.nationality = buildFieldExtraction({
          value: mrz.nationality,
          confidence: mrz.allChecksValid ? Math.max(baseConfNorm, 0.9) : baseConfNorm,
          formatValid: true,
        })
      }
      if (!result.valid_till && mrz.expiryDate) {
        result.valid_till = mrz.expiryDate
        fields.valid_till = buildFieldExtraction({
          value: mrz.expiryDate,
          confidence: mrz.expiryCheckValid ? Math.max(baseConfNorm, 0.9) : Math.min(baseConfNorm, 0.6),
          formatValid: mrz.expiryCheckValid,
          warnings: mrz.expiryCheckValid ? undefined : ['MRZ expiry date check digit failed.'],
        })
      }
    }
  } else {
    // Non-passport ID extraction: Birth Reg (17), NID (10 spaced/unspaced, 13, 17), TIN (12)
    const brnLabelMatch = normalizedText.match(
      /(?:Birth\s*Registration\s*Number|BRN|নিবন্ধন\s*নং?|নিবন্ধন\s*নম্বর)[:\s.\-]+([0-9OoIl|SsBb\s\-]{17,22})/i
    )
    const nidLabelMatch = normalizedText.match(
      /(?:[1I]D|N[1I]D|National\s*ID|আইডি|পরিচয়পত্র)\s*(?:NO\.?|No\.?|Number|নং|নম্বর)?[:\s.\-]+([0-9OoIl|SsBb]{3,4}[\s\-]?[0-9OoIl|SsBb]{3,4}[\s\-]?[0-9OoIl|SsBb]{3,10})/i
    )
    const tinLabelMatch = normalizedText.match(/(?:TIN|টিআইএন)[:\s.\-]+([0-9\s\-]{12,15})/i)

    const seventeenDigitMatch = normalizedText.match(/\b(19\d{15}|20\d{15})\b/)
    const thirteenDigitMatch = normalizedText.match(/\b(\d{13})\b/)
    const spacedTenDigitMatch = normalizedText.match(/\b(\d{3}\s+\d{3}\s+\d{4})\b/)
    const tenDigitMatch = normalizedText.match(/\b(\d{10})\b/)
    const twelveDigitMatch = normalizedText.match(/\b(\d{12})\b/)

    const isBirthCert =
      preferredDocType === 'birth_certificate' ||
      lowerText.includes('birth registration') ||
      lowerText.includes('bdris')
    const isTinDoc = preferredDocType === 'tin_certificate' || lowerText.includes('tin')
    const isEduDoc = preferredDocType === 'educational_transcript'

    if (brnLabelMatch?.[1] || (isBirthCert && seventeenDigitMatch?.[1])) {
      const rawBrn = brnLabelMatch?.[1] || seventeenDigitMatch![1]!
      const check = validateBirthRegNumber(rawBrn)
      result.br_number = check.normalized
      result.id_number = check.normalized
      primaryIdValid = check.valid
      fields.br_number = buildFieldExtraction({
        value: check.normalized,
        rawValue: check.rawValue,
        confidence: check.corrected ? Math.min(baseConfNorm, 0.78) : baseConfNorm,
        formatValid: check.valid,
        warnings: check.warnings,
      })
    } else if (tinLabelMatch?.[1] || (isTinDoc && twelveDigitMatch?.[1])) {
      const rawTin = (tinLabelMatch?.[1] || twelveDigitMatch![1]!).replace(/[\s\-]+/g, '')
      result.id_number = rawTin
      const valid = /^\d{12}$/.test(rawTin)
      primaryIdValid = valid
      fields.id_number = buildFieldExtraction({
        value: rawTin,
        confidence: baseConfNorm,
        formatValid: valid,
        warnings: valid ? undefined : ['e-TIN must be exactly 12 digits.'],
      })
    } else if (
      nidLabelMatch?.[1] ||
      (!isEduDoc && (seventeenDigitMatch?.[1] || thirteenDigitMatch?.[1] || spacedTenDigitMatch?.[1] || tenDigitMatch?.[1]))
    ) {
      const rawNid =
        nidLabelMatch?.[1] ||
        seventeenDigitMatch?.[1] ||
        thirteenDigitMatch?.[1] ||
        spacedTenDigitMatch?.[1] ||
        tenDigitMatch![1]!
      const check = validateNidNumber(rawNid)
      result.nid_number = check.normalized
      result.id_number = check.normalized
      primaryIdValid = check.valid
      fields.nid_number = buildFieldExtraction({
        value: check.normalized,
        rawValue: check.rawValue,
        confidence: check.corrected ? Math.min(baseConfNorm, 0.78) : baseConfNorm,
        formatValid: check.valid,
        warnings: check.warnings,
      })
    }
  }

  // 3. Educational Transcripts / Admit Card (Roll, Reg, Board, Exam, Passing Year)
  if (!isPassportDoc && preferredDocType !== 'birth_certificate' && !lowerText.includes('birth registration')) {
    const rollMatch = normalizedText.match(/(?:[RP]oll|[RP]ol|রোল)\s*(?:No\.?|Number|Noc|নং)?[:\s.\-c=\|]+([0-9OoIl|SsBb]{4,8})/i)
    let rawRoll = rollMatch?.[1]
    if (!rawRoll && preferredDocType === 'educational_transcript') {
      const lines = normalizedText.split('\n')
      for (const line of lines) {
        const l = line.toLowerCase()
        if (!l.includes('institute') && !l.includes('college') && !l.includes('centre') && !l.includes('code') && !l.includes('serial')) {
          const standalone6Digit = line.match(/\b\d{6}\b/)
          if (standalone6Digit) {
            rawRoll = standalone6Digit[0]
            break
          }
        }
      }
    }
    if (rawRoll) {
      const rollCheck = validateExamNumber(rawRoll, 'roll')
      result.roll = rollCheck.normalized
      fields.roll = buildFieldExtraction({
        value: rollCheck.normalized,
        rawValue: rollCheck.rawValue,
        confidence: rollCheck.corrected ? Math.min(baseConfNorm, 0.78) : baseConfNorm,
        formatValid: rollCheck.valid,
        warnings: rollCheck.warnings,
      })
    }

    const regMatch = normalizedText.match(/(?<!Birth\s*)(?:[RP]eg(?:istration)?\.?\s*(?:No\.?|Number)?|রেজি(?:স্ট্রেশন)?\s*(?:নং)?)[:\s.\-c=\|]+([0-9OoIl|SsBb]{6,12})/i)
    let rawReg = regMatch?.[1]
    if (!rawReg && preferredDocType === 'educational_transcript') {
      const standalone10Digit = normalizedText.match(/\b\d{10}\b/)
      if (standalone10Digit) rawReg = standalone10Digit[0]
    }
    if (rawReg) {
      const regCheck = validateExamNumber(rawReg, 'reg_no')
      result.reg_no = regCheck.normalized
      fields.reg_no = buildFieldExtraction({
        value: regCheck.normalized,
        rawValue: regCheck.rawValue,
        confidence: regCheck.corrected ? Math.min(baseConfNorm, 0.78) : baseConfNorm,
        formatValid: regCheck.valid,
        warnings: regCheck.warnings,
      })
    }

    // Passing / Examination Year
    const yearMatch = normalizedText.match(
      /(?:Examination|Exam|Passing\s*Year|Year|সাল|পরীক্ষা)[\s:\-–—of]{1,8}((?:19|20)\d{2})\b/i
    )
    if (yearMatch?.[1]) {
      result.exam_year = yearMatch[1]
      result.passing_year = yearMatch[1]
      fields.passing_year = buildFieldExtraction({
        value: yearMatch[1],
        confidence: baseConfNorm,
        formatValid: true,
      })
    }
  }

  // Board Detection (Unicode-safe for both English and Bengali board names)
  const boards = [
    'Dhaka', 'Chattogram', 'Chittagong', 'Rajshahi', 'Cumilla', 'Comilla',
    'Barishal', 'Barisal', 'Sylhet', 'Dinajpur', 'Mymensingh', 'Madrasah',
    'Technical', 'Jessore', 'যশোর', 'ঢাকা', 'চট্টগ্রাম', 'রাজশাহী',
    'কুমিল্লা', 'বরিশাল', 'সিলেট', 'দিনাজপুর', 'ময়মনসিংহ', 'মাদ্রাসা',
  ]
  for (const b of boards) {
    const isAscii = /^[A-Za-z]+$/.test(b)
    const matched = isAscii
      ? new RegExp('\\b' + b + '\\b', 'i').test(cleanRaw)
      : cleanRaw.includes(b)
    if (matched) {
      result.board = b
      fields.board = buildFieldExtraction({
        value: b,
        confidence: baseConfNorm,
        formatValid: true,
      })
      break
    }
  }

  // Exam Name
  if (/HSC|Higher\s*Secondary/i.test(cleanRaw)) {
    result.exam_name = 'HSC Exam'
  } else if (/SSC|Secondary\s*School/i.test(cleanRaw)) {
    result.exam_name = 'SSC Exam'
  } else if (/JSC|Junior\s*School/i.test(cleanRaw)) {
    result.exam_name = 'JSC Exam'
  } else if (/PSC|Primary\s*(?:Education|School)/i.test(cleanRaw)) {
    result.exam_name = 'PSC Exam'
  } else if (/Alim|আলিম/i.test(cleanRaw)) {
    result.exam_name = 'Alim Exam'
  } else if (/Dakhil|দাখিল/i.test(cleanRaw)) {
    result.exam_name = 'Dakhil Exam'
  }
  if (result.exam_name) {
    fields.exam_name = buildFieldExtraction({
      value: result.exam_name,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 4. Date of Birth (DOB)
  const dobLabelMatch = normalizedText.match(
    /(?:Date\s*of\s*Birth|DOB|DOR|জন্ম\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2})/i
  )
  if (dobLabelMatch?.[1]) {
    result.dob = dobLabelMatch[1].trim()
  } else {
    const allDates = [...normalizedText.matchAll(/(?:\b|\D)([0-2]?[0-9]|3[01])\s+(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(19\d{2}|20\d{2})\b/gi)]
    if (result.id_number && allDates.length > 0) {
      const birthYear = result.id_number.slice(0, 4)
      const matchByYear = allDates.find(d => d[3] === birthYear)
      if (matchByYear) {
        result.dob = `${matchByYear[1]} ${matchByYear[2]} ${matchByYear[3]}`
      }
    }
    if (!result.dob && allDates.length > 0) {
      const lastDate = allDates[allDates.length - 1]
      if (lastDate) {
        result.dob = `${lastDate[1]} ${lastDate[2]} ${lastDate[3]}`
      }
    } else if (!result.dob) {
      const dateMatch = normalizedText.match(/\b([0-2]?[0-9]|3[01])[\/\-\.](0?[1-9]|1[0-2])[\/\-\.](19\d{2}|20\d{2})\b/)
      if (dateMatch) {
        result.dob = dateMatch[0]
      }
    }
  }
  if (!result.dob && mrz?.detected && mrz.dateOfBirth) {
    result.dob = mrz.dateOfBirth
  }
  if (result.dob) {
    fields.dob = buildFieldExtraction({
      value: result.dob,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 5. Gender / Sex
  const genderMatch = cleanRaw.match(/(?:Sex|Gender|লিঙ্গ)[:\s.\-]+(MALE|FEMALE|OTHER|M|F|পুরুষ|মহিলা)\b/i) || cleanRaw.match(/\b(MALE|FEMALE)\b/i)
  if (genderMatch) {
    const gVal = (genderMatch[1] || genderMatch[0]).toUpperCase()
    if (gVal === 'MALE' || gVal === 'M' || gVal === 'পুরুষ') {
      result.gender = 'পুরুষ (Male)'
    } else if (gVal === 'FEMALE' || gVal === 'F' || gVal === 'মহিলা') {
      result.gender = 'মহিলা (Female)'
    } else {
      result.gender = gVal
    }
  } else if (mrz?.detected && mrz.sex) {
    result.gender = mrz.sex === 'M' ? 'পুরুষ (Male)' : mrz.sex === 'F' ? 'মহিলা (Female)' : 'Other'
  }
  if (result.gender) {
    fields.gender = buildFieldExtraction({
      value: result.gender,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 6. Registration Date & Issuance Date
  const bdrisHeaderBlock = cleanRaw.match(/([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4})\s+([A-Za-z\s]+(?:PARISHAD|POURASHAVA|CORPORATION|OFFICE))\s+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4})/i)
  if (bdrisHeaderBlock) {
    result.registration_date = bdrisHeaderBlock[1]!.trim()
    result.institution = bdrisHeaderBlock[2]!.trim()
    result.issue_date = bdrisHeaderBlock[3]!.trim()
  } else {
    const issuanceDateMatch = normalizedText.match(/(?:ISSUANCE\s*DATE|Date\s*of\s*Issue|Issue\s*Date|ইস্যু\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4}|[0-9]{4}-[0-9]{2}-[0-9]{2})/i)
    if (issuanceDateMatch?.[1]) {
      result.issue_date = issuanceDateMatch[1].trim()
      fields.issue_date = buildFieldExtraction({
        value: result.issue_date,
        confidence: baseConfNorm,
        formatValid: true,
      })
    }
    const regDateMatch = normalizedText.match(/(?:REGISTRATION\s*DATE|নিবন্ধন\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4})/i)
    if (regDateMatch?.[1]) {
      result.registration_date = regDateMatch[1].trim()
    }
  }

  // 7. Blood Group
  const bloodMatch =
    cleanRaw.match(/(?:Blood\s*(?:Group|Grou|Grp)?|রক্তের\s*গ্রুপ)[:\s.\-]*\s*([ABO]{1,2}[+-])/i) ||
    cleanRaw.match(/\b([ABO]{1,2}[+-])\b/i)
  if (bloodMatch) {
    result.blood_group = (bloodMatch[1] || bloodMatch[0]).trim().toUpperCase()
  }

  // 8. English Name
  if (/REGISTERED\s*PERSON/i.test(cleanRaw)) {
    const regMatch =
      cleanRaw.match(/REGISTERED\s*PERSON\s*(?:NAME)?[:\s]+([A-Za-z.\s]{3,40})(?:—|–|-|\n|\r|$)/i)
    if (regMatch?.[1]) {
      const enName = regMatch[1].trim().replace(/^[^A-Za-z]+/, '').replace(/[^A-Za-z.\s]/g, '').trim()
      if (enName && !/MOTHER|FATHER|PLACE|SEX|BIRTH|NATIONALITY/i.test(enName)) {
        result.full_name_en = enName
      }
    }
  } else if (isPassportDoc) {
    // Passport Surname + Given Name OR Full Name
    const surnameMatch = cleanRaw.match(/(?:Surname|বংশগত\s*নাম)[:\s.\-]+([A-Za-z\.\s]{2,40})/i)
    const givenMatch = cleanRaw.match(/(?:Given\s*Name|প্রদত্ত\s*নাম)[:\s.\-]+([A-Za-z\.\s]{2,40})/i)
    const fullNameMatch = cleanRaw.match(/(?:Full\s*Name|Name)[:\s.\-]+([A-Za-z\.\s]{3,50})/i)
    if (givenMatch?.[1] && surnameMatch?.[1]) {
      result.full_name_en = `${givenMatch[1].trim()} ${surnameMatch[1].trim()}`.replace(/\s+/g, ' ')
    } else if (fullNameMatch?.[1]) {
      const val = fullNameMatch[1].split(/\r?\n/)[0]!.trim()
      if (val && !/republic|bangladesh|passport|given|surname/i.test(val)) {
        result.full_name_en = val
      }
    } else if (mrz?.detected && mrz.fullName) {
      result.full_name_en = mrz.fullName
    }
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const match = line.match(/(?:Name\s*(?:of\s*(?:Examinee|Assessee|Candidate))?|Name)[:\s.\-]+([A-Za-z\.\s]{3,45})/i)
      if (match?.[1]) {
        const val = match[1].trim()
        if (
          val &&
          !/father|mother|date|blood|roll|govt|republic|bangladesh|board|national|registered|person/i.test(val)
        ) {
          result.full_name_en = val
          break
        }
      }
    }
  }
  if (result.full_name_en) {
    fields.full_name_en = buildFieldExtraction({
      value: result.full_name_en,
      confidence: baseConfNorm,
      formatValid: result.full_name_en.length >= 2,
    })
  }

  // Reconcile Passport visual fields against ICAO 9303 MRZ (never silently overwrite conflicts!)
  if (isPassportDoc && mrz?.detected) {
    const reconciliation = reconcilePassportWithMrz(
      {
        passport_number: result.passport_number,
        full_name_en: result.full_name_en,
        dob: result.dob,
        valid_till: result.valid_till,
        sex: result.gender,
      },
      mrz
    )
    if (reconciliation.mismatches.length > 0) {
      result.mrz_mismatches = reconciliation.mismatches.map((m) => m.message)
      for (const mm of reconciliation.mismatches) {
        if (mm.field === 'passport_number') {
          primaryIdHasConflict = true
          fields.passport_number = buildFieldExtraction({
            value: result.passport_number || mm.visualValue,
            rawValue: mm.visualValue,
            confidence: Math.min(baseConfNorm, 0.6),
            formatValid: true,
            hasConflict: true,
            warnings: [mm.message],
          })
        } else if (mm.field === 'full_name_en') {
          fields.full_name_en = buildFieldExtraction({
            value: result.full_name_en || mm.visualValue,
            rawValue: mm.visualValue,
            confidence: Math.min(baseConfNorm, 0.7),
            formatValid: true,
            hasConflict: true,
            warnings: [mm.message],
          })
        }
      }
    } else if (mrz.allChecksValid && result.passport_number && fields.passport_number?.status !== 'invalid') {
      // MRZ check digits ALL passed AND match visual passport number — boost confidence
      fields.passport_number = buildFieldExtraction({
        value: result.passport_number,
        rawValue: fields.passport_number?.rawValue,
        confidence: Math.max(baseConfNorm, 0.96),
        formatValid: true,
      })
      primaryIdValid = true
    }
  }

  // 9. Bengali Name
  if (/নিবন্ধিত\s*ব্যক্তির/i.test(cleanRaw)) {
    const regBnMatch = cleanRaw.match(/নিবন্ধিত\s*ব্যক্তির\s*(?:নাম)?[:\s]*([\u0980-\u09FF\.\s]+?)(?:REGISTERED|\r|\n|$)/i)
    const bnName = regBnMatch?.[1] ? regBnMatch[1].trim() : ''
    if (bnName && bnName.length >= 3 && !/পিতা|মাতা|জন্ম|বাংলাদেশ/.test(bnName)) {
      result.full_name_bn = bnName
    }
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const match = line.match(/(?:নাম)[:\s.\-]+([^\r\n]+)/)
      if (match?.[1]) {
        const val = match[1].replace(/REGISTERED\s*PERSON.*$/i, '').trim()
        const bnMatch = val.match(/[\u0980-\u09FF\.\s]{3,40}/)
        if (bnMatch) {
          const bnClean = bnMatch[0].trim()
          if (bnClean && !/পিতা|মাতা|জন্ম|রক্ত|গণপ্রজাতন্ত্রী|বাংলাদেশ|জাতীয়/i.test(bnClean)) {
            result.full_name_bn = bnClean
            break
          }
        }
      }
    }
  }
  if (result.full_name_bn) {
    fields.full_name_bn = buildFieldExtraction({
      value: result.full_name_bn,
      confidence: baseConfNorm,
      formatValid: result.full_name_bn.length >= 2,
    })
  }

  // Only assign candidate_name for educational transcripts / admit cards
  if (
    (result.doc_title && (result.doc_title.includes('প্রবেশপত্র') || result.doc_title.includes('শিক্ষা'))) ||
    preferredDocType === 'educational_transcript'
  ) {
    result.candidate_name = result.full_name_en
  }

  // 10. Father's Name
  const tableFatherBn = cleanRaw.match(/পিতার\s*নাম[:\s]+([^\r\n]+)/i)
  const tableFatherEn = cleanRaw.match(/FATHER(?:'S)?\s*NAME[:\s]+([^\r\n]+)/i)

  if (tableFatherBn?.[1] && !/জাতীয়তা|পিতা|মাতা/.test(tableFatherBn[1])) {
    let f = tableFatherBn[1].trim().replace(/FATHER.*$/i, '').trim()
    f = f.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (f) result.father_name = f
  } else if (tableFatherEn?.[1]) {
    let f = tableFatherEn[1].trim().replace(/(?:BANGLADESHI|NATIONALITY|MOTHER|PLACE).*$/i, '').trim()
    f = f.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (f) result.father_name = f
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const fatherMatch = line.match(/(?:Father(?:'s)?(?:\s*Name)?|পিতা|পিতার\s*নাম)[:\s.\-]+([^\r\n]+)/i)
      if (fatherMatch?.[1]) {
        let rawFather = fatherMatch[1]
        rawFather = rawFather.replace(/(?:মাতা|Mother|Nationality|জাতীয়তা|Date|তারিখ|Sex|লিঙ্গ).*$/i, '').trim()
        rawFather = rawFather.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
        if (rawFather.length >= 3 && !/father|nationality/i.test(rawFather)) {
          result.father_name = rawFather
          break
        }
      }
    }
  }
  if (result.father_name) {
    fields.father_name = buildFieldExtraction({
      value: result.father_name,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 11. Mother's Name
  const tableMotherBn = cleanRaw.match(/মাতার\s*নাম[:\s]+([^\r\n]+)/i)
  const tableMotherEn = cleanRaw.match(/MOTHER(?:'S)?\s*NAME[:\s]+([^\r\n]+)/i)

  if (tableMotherBn?.[1] && !/জাতীয়তা|পিতা|মাতা/.test(tableMotherBn[1])) {
    let m = tableMotherBn[1].trim().replace(/MOTHER.*$/i, '').trim()
    m = m.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (m) result.mother_name = m
  } else if (tableMotherEn?.[1]) {
    let m = tableMotherEn[1].trim().replace(/(?:BANGLADESHI|NATIONALITY|FATHER|PLACE).*$/i, '').trim()
    m = m.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (m) result.mother_name = m
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const motherMatch = line.match(/(?:Mother(?:'s)?(?:\s*Name)?|মাতা|মাতার\s*নাম)[:\s.\-]+([^\r\n]+)/i)
      if (motherMatch?.[1]) {
        let rawMother = motherMatch[1]
        rawMother = rawMother.replace(/(?:পিতা|Father|Nationality|জাতীয়তা|Date|তারিখ|Sex|লিঙ্গ|ID).*$/i, '').trim()
        rawMother = rawMother.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
        if (rawMother.length >= 3 && !/mother|nationality/i.test(rawMother)) {
          result.mother_name = rawMother
          break
        }
      }
    }
  }
  if (result.mother_name) {
    fields.mother_name = buildFieldExtraction({
      value: result.mother_name,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 12. Place of Birth / Address
  const pobTable = cleanRaw.match(/(?:PLACE\s*OF\s*BIRTH|জন্মস্থান)[:\s]+([A-Za-z\u0980-\u09FF]{3,25})/i)
  if (pobTable?.[1]) {
    result.address = pobTable[1].trim()
  } else {
    const pobMatch = cleanRaw.match(/(?:Place\s*of\s*Birth|জন্মস্থান)[:\s.\-]+([^\r\n]+)/i)
    if (pobMatch?.[1]) {
      let pob = pobMatch[1].replace(/(?:Mother|Father|Nationality|মাতা|পিতা|জাতীয়তা).*$/i, '').trim()
      pob = pob.replace(/[^A-Za-z\u0980-\u09FF\s,\.\-]/g, '').trim()
      if (pob.length >= 3) {
        result.address = pob
      }
    } else {
      const addrMatch = cleanRaw.match(/(?:Address|ঠিকানা)[:\s.\-]+([A-Za-z\u0980-\u09FF0-9\.\s,\/\-]{6,80})/i)
      if (addrMatch?.[1]) {
        result.address = addrMatch[1].split(/\r?\n/)[0]!.trim()
      }
    }
  }
  if (result.address) {
    fields.address = buildFieldExtraction({
      value: result.address,
      confidence: baseConfNorm,
      formatValid: true,
    })
  }

  // 13. Issuing Office / Organization
  if (!result.institution) {
    const officeTable = cleanRaw.match(/REGISTRATION\s*OFFICE[:\s]+([A-Za-z\u0980-\u09FF\s]{4,35}?)(?:ISSUANCE|\r|\n)/i)
    if (officeTable?.[1] && !/ISSUANCE|DATE/i.test(officeTable[1])) {
      result.institution = officeTable[1].trim()
    } else {
      const officeMatch = cleanRaw.match(/(?:REGISTRATION\s*OFFICE|নিবন্ধন\s*কার্যালয়|নিবন্ধন\s*অফিস)[:\s.\-]+([^\r\n]+)/i)
      if (officeMatch?.[1]) {
        let office = officeMatch[1].replace(/(?:ISSUANCE\s*DATE|ইস্যু\s*তারিখ).*$/i, '').trim()
        office = office.replace(/[^A-Za-z\u0980-\u09FF\s,\.\-]/g, '').trim()
        if (office.length >= 3 && !/ISSUANCE|DATE/i.test(office)) {
          result.institution = office
        }
      }
    }
  }

  // 14. Business / Trade License
  const busMatch = cleanRaw.match(/(?:Business\s*Name|প্রতিষ্ঠানের\s*নাম)[:\s.\-]+([A-Za-z\u0980-\u09FF0-9\.\s&]{3,45})/i)
  if (busMatch?.[1]) {
    result.business_name = busMatch[1].split(/\r?\n/)[0]!.trim()
  }

  // Honest verification status — NEVER mark invalid, conflicting, or low-confidence extractions as verified
  const anyInvalidOrConflict =
    primaryIdHasConflict ||
    Object.values(fields).some((f) => f.status === 'invalid')
  const anyNeedsReview = Object.values(fields).some(
    (f) => f.status === 'needs_verification' || f.status === 'low_confidence'
  )
  const hasVerifiedPrimaryKey =
    (primaryIdValid && !primaryIdHasConflict) ||
    Boolean(fields.roll?.verified)

  if (anyInvalidOrConflict) {
    result.status = 'যাচাই প্রয়োজন — অসামঞ্জস্যতা শনাক্ত (Verification Required)'
  } else if (hasVerifiedPrimaryKey && !anyNeedsReview && baseConfNorm >= 0.85) {
    result.status = 'যাচাইকৃত (Verified by OCR)'
  } else if (baseConfNorm < 0.65) {
    result.status = 'অস্পষ্ট ছবি — পুনরায় যাচাই করুন (Low Confidence)'
  } else {
    result.status = 'স্ক্যান সম্পন্ন — যাচাই প্রয়োজন (Needs Verification)'
  }

  return result
}

/**
 * Performs high-precision JavaScript OCR on the image buffer using Sharp preprocessing and Tesseract.js.
 * Strictly extracts real text from the image rather than hardcoded mock data.
 */
export async function runJavaScriptOCR(
  imageBuffer: Buffer,
  docType?: string
): Promise<{ success: boolean; document: ParsedDocumentData; rawText: string; cached?: boolean; error?: string }> {
  const contentHash = crypto.createHash('sha256').update(imageBuffer).digest('hex')
  const cacheKey = `${contentHash}:${docType || 'default'}`

  const cached = getCachedOcr(cacheKey)
  if (cached) {
    return {
      ...cached,
      document: { ...cached.document },
      cached: true,
    }
  }

  const existingInFlight = inFlightOcr.get(cacheKey)
  if (existingInFlight) {
    return existingInFlight
  }

  const job = executeJavaScriptOCR(imageBuffer, docType).then((res) => {
    if (res.success) {
      setCachedOcr(cacheKey, res)
    }
    return { ...res, cached: false }
  })

  inFlightOcr.set(cacheKey, job)
  try {
    return await job
  } finally {
    inFlightOcr.delete(cacheKey)
  }
}

interface ImageQualityReport {
  width: number
  height: number
  isColored: boolean
  isDark: boolean
  isLowContrast: boolean
  warnings: string[]
}

async function assessImageQuality(orientedBuffer: Buffer, maxPixels: number): Promise<ImageQualityReport | null> {
  const instance = sharp(orientedBuffer, { limitInputPixels: maxPixels })
  const [metadata, stats] = await Promise.all([
    instance.metadata().catch(() => null),
    instance.stats().catch(() => null),
  ])

  if (!metadata || !metadata.width || !metadata.height) return null

  const warnings: string[] = []
  const width = metadata.width
  const height = metadata.height
  const isColored = metadata.channels !== undefined && metadata.channels >= 3

  if (width < 500 || height < 280) {
    warnings.push('Low-resolution image detected — capture a closer, higher-resolution photo for best accuracy.')
  }

  let isDark = false
  let isLowContrast = false
  if (stats && stats.channels.length > 0) {
    const rgbChannels = stats.channels.slice(0, Math.min(3, stats.channels.length))
    const avgMean = rgbChannels.reduce((acc, c) => acc + c.mean, 0) / rgbChannels.length
    const avgStdev = rgbChannels.reduce((acc, c) => acc + c.stdev, 0) / rgbChannels.length

    if (avgMean < 75) {
      isDark = true
      if (avgMean < 45) {
        warnings.push('Image appears very dark / low-light — retake in brighter lighting if numbers are unclear.')
      }
    } else if (avgMean > 240) {
      warnings.push('Image appears overexposed or washed out — reduce glare for clearer text.')
    }

    if (avgStdev < 22) {
      isLowContrast = true
      warnings.push('Low contrast or blurry image detected — ensure the document is in sharp focus.')
    }
  }

  return { width, height, isColored, isDark, isLowContrast, warnings }
}

function scoreOcrCandidate(parsed: ParsedDocumentData, confidence: number): number {
  let score = confidence
  if (parsed.passport_number && parsed.fields?.passport_number?.status !== 'invalid') score += 25
  if (parsed.mrz_valid) score += 25
  if (parsed.nid_number && parsed.fields?.nid_number?.status !== 'invalid') score += 25
  if (parsed.br_number && parsed.fields?.br_number?.status !== 'invalid') score += 25
  if (parsed.roll && parsed.fields?.roll?.status !== 'invalid') score += 15
  if (parsed.reg_no && parsed.fields?.reg_no?.status !== 'invalid') score += 15
  if (parsed.full_name_en || parsed.full_name_bn) score += 8
  if (parsed.dob) score += 5
  return score
}

function needsSecondaryPass(parsed: ParsedDocumentData, rawText: string, confidence: number, docType?: string): boolean {
  if (rawText.trim().length < 25 || confidence < 65) return true
  if (docType === 'nid_front' && (!parsed.nid_number || parsed.fields?.nid_number?.status === 'invalid')) return true
  if (docType === 'passport' && (!parsed.passport_number || parsed.fields?.passport_number?.status === 'invalid')) return true
  if (docType === 'birth_certificate' && (!parsed.br_number || parsed.fields?.br_number?.status === 'invalid')) return true
  if (docType === 'educational_transcript' && (!parsed.roll || !parsed.reg_no)) return true
  return false
}

async function executeJavaScriptOCR(
  imageBuffer: Buffer,
  docType?: string
): Promise<{ success: boolean; document: ParsedDocumentData; rawText: string; error?: string }> {
  const startedAt = Date.now()
  try {
    const tessDir = findLocalTessDataDir()
    const MAX_INPUT_PIXELS = 25_000_000 // Guard against decompression bombs (e.g. 5000x5000)

    const initialMeta = await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata().catch(() => null)
    if (!initialMeta || !initialMeta.width || !initialMeta.height) {
      return {
        success: false,
        document: { doc_title: 'Unreadable image', confidence: 0 },
        rawText: '',
      }
    }
    if (initialMeta.width * initialMeta.height > MAX_INPUT_PIXELS) {
      return {
        success: false,
        document: { doc_title: 'Image dimensions exceed safe limit', confidence: 0 },
        rawText: '',
      }
    }

    // Step 1: EXIF auto-orientation FIRST so rotated mobile camera photos are upright
    const orientedBuffer =
      initialMeta.orientation && initialMeta.orientation > 1
        ? await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).rotate().toBuffer()
        : imageBuffer

    const quality = await assessImageQuality(orientedBuffer, MAX_INPUT_PIXELS)
    if (!quality) {
      return {
        success: false,
        document: { doc_title: 'Unreadable image', confidence: 0 },
        rawText: '',
      }
    }

    const { width, height, isColored, isDark, isLowContrast, warnings: qualityWarnings } = quality
    const languages = docType === 'passport' ? ['eng'] : ['eng', 'ben']

    interface Candidate {
      strategy: string
      text: string
      confidence: number
      parsed: ParsedDocumentData
      score: number
    }

    const evaluateBuffer = async (strategy: string, buf: Buffer, langs = languages): Promise<Candidate | null> => {
      try {
        const res = await recognizeWithSharedWorker(langs, tessDir, buf)
        if (!res) return null
        const parsed = parseDocumentText(res.text, docType, res.confidence)
        parsed.confidence = Math.round(res.confidence)
        return {
          strategy,
          text: res.text,
          confidence: res.confidence,
          parsed,
          score: scoreOcrCandidate(parsed, res.confidence),
        }
      } catch (err) {
        console.warn(`OCR strategy [${strategy}] failed:`, err instanceof Error ? err.message : 'unknown')
        return null
      }
    }

    let best: Candidate | null = null

    // Primary Strategy: Tailored to document type (fast single pass for clean images)
    if (docType === 'educational_transcript' && isColored) {
      // Green channel removes pink/magenta Guilloche security watermarks on BD admit cards
      const targetWidth = Math.min(1800, Math.max(width, Math.round(width * Math.min(2.0, 1800 / width))))
      const greenBuffer = await sharp(orientedBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
        .extractChannel('green')
        .resize(targetWidth, undefined, { withoutEnlargement: width >= 1800 })
        .linear(1.35, -20)
        .toBuffer()
      best = await evaluateBuffer('green_channel', greenBuffer)
    } else {
      // Optimal resolution + grayscale + gentle normalize + light sharpen (preserves small digits & security details)
      let pipeline = sharp(orientedBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
      if (width > 1800) {
        pipeline = pipeline.resize(1800, undefined, { withoutEnlargement: true })
      } else if (width > 0 && width < 1100) {
        const scale = Math.max(1.4, Math.min(2.0, 1400 / width))
        pipeline = pipeline.resize(Math.round(width * scale), Math.round(height * scale), {
          kernel: 'lanczos3',
        })
      }
      if (isDark) {
        pipeline = pipeline.modulate({ brightness: 1.3 })
      }
      const stdBuffer = await pipeline
        .grayscale()
        .normalize()
        .sharpen({ sigma: 0.8 })
        .toBuffer()
      best = await evaluateBuffer(isDark ? 'grayscale_brightened' : 'grayscale_normalized', stdBuffer)
    }

    // Secondary Verification Pass ONLY when primary output is uncertain or fails key-field validation
    if (!best || needsSecondaryPass(best.parsed, best.text, best.confidence, docType)) {
      let secondaryPipeline = sharp(orientedBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
      if (width > 1800) {
        secondaryPipeline = secondaryPipeline.resize(1800, undefined, { withoutEnlargement: true })
      } else if (width < 1200) {
        const scale = Math.max(1.5, Math.min(2.2, 1600 / width))
        secondaryPipeline = secondaryPipeline.resize(Math.round(width * scale), Math.round(height * scale), {
          kernel: 'lanczos3',
        })
      }
      const enhancedBuffer = await secondaryPipeline
        .grayscale()
        .normalize()
        .linear(isLowContrast ? 1.4 : 1.2, isDark ? 10 : -15)
        .sharpen({ sigma: 1.2 })
        .toBuffer()

      const enhanced = await evaluateBuffer('enhanced_contrast', enhancedBuffer)
      if (enhanced && (!best || enhanced.score > best.score)) {
        best = enhanced
      }
    }

    // Original-Image Fallback: if preprocessing still yielded low confidence or invalid key field, try raw oriented image
    if (!best || needsSecondaryPass(best.parsed, best.text, best.confidence, docType)) {
      const fallback = await evaluateBuffer('original_fallback', orientedBuffer)
      if (fallback && (!best || fallback.score > best.score)) {
        best = fallback
      }
    }

    const recognizedText = best?.text ?? ''
    const confidence = best?.confidence ?? 0
    const parsed = best?.parsed ?? parseDocumentText('', docType, 0)
    parsed.confidence = Math.round(confidence)
    parsed.preprocessing_strategy = best?.strategy ?? 'none'
    if (qualityWarnings.length > 0) {
      parsed.quality_warnings = qualityWarnings
    }

    // Targeted Roll & Reg box crop for Admit Cards when still missing
    if (
      (docType === 'educational_transcript' || /admit|certificate|secondary|intermediate|roll|reg/i.test(recognizedText)) &&
      (!parsed.roll || !parsed.reg_no) &&
      width && height
    ) {
      try {
        const left = Math.round(width * 0.65)
        const top = Math.round(height * 0.30)
        const cropW = Math.min(Math.round(width * 0.33), width - left)
        const cropH = Math.min(Math.round(height * 0.28), height - top)

        if (cropW > 50 && cropH > 30) {
          const cropped = await sharp(orientedBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
            .extract({ left, top, width: cropW, height: cropH })
            .grayscale()
            .normalize()
            .toBuffer()

          const cropRes = await recognizeWithSharedWorker(['eng'], tessDir, cropped)
          if (cropRes) {
            const cropText = cropRes.text
            const cropConf = Math.max(0, Math.min(1, cropRes.confidence / 100))
            if (!parsed.roll) {
              const rollMatch = cropText.match(/(?:Roll|রোল)\s*(?:No\.?|Number)?[:\s.\-c=\|]+([0-9OoIl|SsBb]{5,8})/i) || cropText.match(/\b\d{6}\b/)
              if (rollMatch) {
                const check = validateExamNumber(rollMatch[1] || rollMatch[0], 'roll')
                parsed.roll = check.normalized
                parsed.fields = parsed.fields || {}
                parsed.fields.roll = buildFieldExtraction({
                  value: check.normalized,
                  rawValue: check.rawValue,
                  confidence: cropConf,
                  formatValid: check.valid,
                  warnings: check.warnings,
                })
              }
            }
            if (!parsed.reg_no) {
              const regMatch = cropText.match(/(?:Reg|রেজি)\s*(?:No\.?|Number)?[:\s.\-c=\|]+([0-9OoIl|SsBb]{8,12})/i) || cropText.match(/\b\d{10}\b/)
              if (regMatch) {
                const check = validateExamNumber(regMatch[1] || regMatch[0], 'reg_no')
                parsed.reg_no = check.normalized
                parsed.fields = parsed.fields || {}
                parsed.fields.reg_no = buildFieldExtraction({
                  value: check.normalized,
                  rawValue: check.rawValue,
                  confidence: cropConf,
                  formatValid: check.valid,
                  warnings: check.warnings,
                })
              }
            }
          }
        }
      } catch (cropErr) {
        console.warn('Targeted Roll/Reg box crop skipped:', cropErr instanceof Error ? cropErr.message : 'unknown')
      }
    }

    parsed.processing_ms = Date.now() - startedAt

    return {
      success: true,
      document: parsed,
      rawText: recognizedText,
    }
  } catch (err: any) {
    console.error('Error running JavaScript Tesseract OCR:', err)
    return {
      success: false,
      document: {
        raw_text: '',
        doc_title: 'OCR প্রক্রিয়াকরণে ত্রুটি',
        status: 'ম্যানুয়াল ইনপুট প্রয়োজন',
        processing_ms: Date.now() - startedAt,
      },
      rawText: '',
      error: err?.message || 'JavaScript OCR recognition failed',
    }
  }
}

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import sharp from 'sharp'
import Tesseract from 'tesseract.js'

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
  roll?: string
  reg_no?: string
  board?: string
  exam_name?: string
  exam_year?: string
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
}

// Map Bengali digits to English digits for consistent regex matching
const BN_TO_EN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
}

export function normalizeDigits(str: string): string {
  return str.replace(/[০-৯]/g, (char) => BN_TO_EN_DIGITS[char] || char)
}

/**
 * Parses raw text extracted by OCR into structured citizen document fields.
 * Every field is derived strictly from the text found in the image.
 */
export function parseDocumentText(rawText: string, preferredDocType?: string): ParsedDocumentData {
  const cleanRaw = (rawText || '').trim()
  const normalizedText = normalizeDigits(cleanRaw)
  const lowerText = cleanRaw.toLowerCase()

  const result: ParsedDocumentData = {
    raw_text: cleanRaw.slice(0, 1500),
    verified_source: 'JavaScript Vision OCR (Tesseract)',
  }

  // 1. Determine Document Title & Type
  if (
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

  // 2. ID / NID / Birth Reg / TIN Extraction
  const seventeenDigitMatch = normalizedText.match(/\b(19\d{15}|20\d{15}|\d{17})\b/)
  const tenDigitMatch = normalizedText.match(/\b\d{10}\b/)
  const twelveDigitMatch = normalizedText.match(/\b\d{12}\b/)

  const nidLabelMatch = normalizedText.match(/(?:[1I]D|N[1I]D|আইডি)\s*(?:NO|No|Number)?[:\s.\-]+([0-9]{10,17})/i)
  const brnLabelMatch = normalizedText.match(/(?:Birth\s*Registration\s*Number|BRN|নিবন্ধন\s*নং?|নিবন্ধন\s*নম্বর)[:\s.\-]+([0-9]{17})/i)
  const tinLabelMatch = normalizedText.match(/(?:TIN|টিআইএন)[:\s.\-]+([0-9]{12})/i)

  if (brnLabelMatch) {
    result.id_number = brnLabelMatch[1]
  } else if (nidLabelMatch) {
    result.id_number = nidLabelMatch[1]
  } else if (tinLabelMatch) {
    result.id_number = tinLabelMatch[1]
  } else if (seventeenDigitMatch) {
    result.id_number = seventeenDigitMatch[1]
  } else if (twelveDigitMatch && (preferredDocType === 'tin_certificate' || lowerText.includes('tin'))) {
    result.id_number = twelveDigitMatch[0]
  } else if (tenDigitMatch && preferredDocType !== 'educational_transcript') {
    result.id_number = tenDigitMatch[0]
  }

  // 3. Educational Transcripts / Admit Card (Roll, Reg, Board, Exam)
  if (preferredDocType !== 'birth_certificate' && !lowerText.includes('birth registration')) {
    const rollMatch = normalizedText.match(/(?:[RP]oll|[RP]ol|রোল)\s*(?:No\.?|Number|Noc|নং)?[:\s.\-c=\|]+([0-9]{4,8})/i)
    if (rollMatch) {
      result.roll = rollMatch[1]
    } else if (preferredDocType === 'educational_transcript') {
      const lines = normalizedText.split('\n')
      for (const line of lines) {
        const l = line.toLowerCase()
        if (!l.includes('institute') && !l.includes('college') && !l.includes('centre') && !l.includes('code') && !l.includes('serial')) {
          const standalone6Digit = line.match(/\b\d{6}\b/)
          if (standalone6Digit) {
            result.roll = standalone6Digit[0]
            break
          }
        }
      }
    }

    const regMatch = normalizedText.match(/(?<!Birth\s*)(?:[RP]eg(?:istration)?\.?\s*(?:No\.?|Number)?|রেজি(?:স্ট্রেশন)?\s*(?:নং)?)[:\s.\-c=\|]+([0-9]{6,12})/i)
    if (regMatch) {
      result.reg_no = regMatch[1]
    } else if (preferredDocType === 'educational_transcript') {
      const standalone10Digit = normalizedText.match(/\b\d{10}\b/)
      if (standalone10Digit) result.reg_no = standalone10Digit[0]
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
      break
    }
  }

  // Exam Name
  if (/HSC|Higher\s*Secondary/i.test(cleanRaw)) {
    result.exam_name = 'HSC Exam'
  } else if (/SSC|Secondary\s*School/i.test(cleanRaw)) {
    result.exam_name = 'SSC Exam'
  } else if (/Alim|আলিম/i.test(cleanRaw)) {
    result.exam_name = 'Alim Exam'
  } else if (/Dakhil|দাখিল/i.test(cleanRaw)) {
    result.exam_name = 'Dakhil Exam'
  }

  // 4. Date of Birth (DOB)
  const dobLabelMatch = normalizedText.match(
    /(?:Date\s*of\s*Birth|DOB|DOR|জন্ম\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4})/i
  )
  if (dobLabelMatch) {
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
      result.dob = `${lastDate[1]} ${lastDate[2]} ${lastDate[3]}`
    } else if (!result.dob) {
      const dateMatch = normalizedText.match(/\b([0-2]?[0-9]|3[01])[\/\-\.](0?[1-9]|1[0-2])[\/\-\.](19\d{2}|20\d{2})\b/)
      if (dateMatch) {
        result.dob = dateMatch[0]
      }
    }
  }

  // 5. Gender / Sex
  const genderMatch = cleanRaw.match(/(?:Sex|Gender|লিঙ্গ)[:\s.\-]+(MALE|FEMALE|OTHER|পুরুষ|মহিলা)/i) || cleanRaw.match(/\b(MALE|FEMALE)\b/i)
  if (genderMatch) {
    const gVal = (genderMatch[1] || genderMatch[0]).toUpperCase()
    if (gVal === 'MALE' || gVal === 'পুরুষ') {
      result.gender = 'পুরুষ (Male)'
    } else if (gVal === 'FEMALE' || gVal === 'মহিলা') {
      result.gender = 'মহিলা (Female)'
    } else {
      result.gender = gVal
    }
  }

  // 6. Registration Date & Issuance Date
  const bdrisHeaderBlock = cleanRaw.match(/([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4})\s+([A-Za-z\s]+(?:PARISHAD|POURASHAVA|CORPORATION|OFFICE))\s+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4})/i)
  if (bdrisHeaderBlock) {
    result.registration_date = bdrisHeaderBlock[1].trim()
    result.institution = bdrisHeaderBlock[2].trim()
    result.issue_date = bdrisHeaderBlock[3].trim()
  } else {
    const issuanceDateMatch = cleanRaw.match(/(?:ISSUANCE\s*DATE|Issue\s*Date|ইস্যু\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4})/i)
    if (issuanceDateMatch) {
      result.issue_date = issuanceDateMatch[1].trim()
    }
    const regDateMatch = cleanRaw.match(/(?:REGISTRATION\s*DATE|নিবন্ধন\s*তারিখ)[:\s.\-]+([0-9]{1,2}\s+[A-Za-z]{3,9}\s+[0-9]{4}|[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{4})/i)
    if (regDateMatch) {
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
    // Birth Certificate BDRIS table format
    const regMatch =
      cleanRaw.match(/REGISTERED\s*PERSON\s*(?:NAME)?[:\s]+([A-Za-z.\s]{3,40})(?:—|–|-|\n|\r|$)/i)
    if (regMatch) {
      const enName = regMatch[1].trim().replace(/^[^A-Za-z]+/, '').replace(/[^A-Za-z.\s]/g, '').trim()
      if (enName && !/MOTHER|FATHER|PLACE|SEX|BIRTH|NATIONALITY/i.test(enName)) {
        result.full_name_en = enName
      }
    }
  } else {
    // NID / Admit Card English Name
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const match = line.match(/(?:Name\s*(?:of\s*(?:Examinee|Assessee|Candidate))?|Name)[:\s.\-]+([A-Za-z\.\s]{3,40})/i)
      if (match) {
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

  // 9. Bengali Name
  if (/নিবন্ধিত\s*ব্যক্তির/i.test(cleanRaw)) {
    const regBnMatch = cleanRaw.match(/নিবন্ধিত\s*ব্যক্তির\s*(?:নাম)?[:\s]*([\u0980-\u09FF\.\s]+?)(?:REGISTERED|\r|\n|$)/i)
    const bnName = regBnMatch ? regBnMatch[1].trim() : ''
    if (bnName && bnName.length >= 3 && !/পিতা|মাতা|জন্ম|বাংলাদেশ/.test(bnName)) {
      result.full_name_bn = bnName
    }
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const match = line.match(/(?:নাম)[:\s.\-]+([^\r\n]+)/)
      if (match) {
        let val = match[1].replace(/REGISTERED\s*PERSON.*$/i, '').trim()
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

  // Only assign candidate_name for educational transcripts / admit cards
  if (
    (result.doc_title && (result.doc_title.includes('প্রবেশপত্র') || result.doc_title.includes('শিক্ষা'))) ||
    preferredDocType === 'educational_transcript'
  ) {
    result.candidate_name = result.full_name_en
  }

  // 10. Father's Name
  // BDRIS Table formats first
  const tableFatherBn = cleanRaw.match(/পিতার\s*নাম[:\s]+([^\r\n]+)/i)
  const tableFatherEn = cleanRaw.match(/FATHER(?:'S)?\s*NAME[:\s]+([^\r\n]+)/i)

  if (tableFatherBn && !/জাতীয়তা|পিতা|মাতা/.test(tableFatherBn[1])) {
    let f = tableFatherBn[1].trim().replace(/FATHER.*$/i, '').trim()
    f = f.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (f) result.father_name = f
  } else if (tableFatherEn) {
    let f = tableFatherEn[1].trim().replace(/(?:BANGLADESHI|NATIONALITY|MOTHER|PLACE).*$/i, '').trim()
    f = f.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (f) result.father_name = f
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const fatherMatch = line.match(/(?:Father(?:'s)?(?:\s*Name)?|পিতা|পিতার\s*নাম)[:\s.\-]+([^\r\n]+)/i)
      if (fatherMatch) {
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

  // 11. Mother's Name
  // BDRIS Table formats first
  const tableMotherBn = cleanRaw.match(/মাতার\s*নাম[:\s]+([^\r\n]+)/i)
  const tableMotherEn = cleanRaw.match(/MOTHER(?:'S)?\s*NAME[:\s]+([^\r\n]+)/i)

  if (tableMotherBn && !/জাতীয়তা|পিতা|মাতা/.test(tableMotherBn[1])) {
    let m = tableMotherBn[1].trim().replace(/MOTHER.*$/i, '').trim()
    m = m.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    result.mother_name = m
  } else if (tableMotherEn) {
    let m = tableMotherEn[1].trim().replace(/(?:BANGLADESHI|NATIONALITY|FATHER|PLACE).*$/i, '').trim()
    m = m.replace(/[^A-Za-z\u0980-\u09FF\.\s]/g, '').trim()
    if (m) result.mother_name = m
  } else {
    const lines = cleanRaw.split(/\r?\n/)
    for (const line of lines) {
      const motherMatch = line.match(/(?:Mother(?:'s)?(?:\s*Name)?|মাতা|মাতার\s*নাম)[:\s.\-]+([^\r\n]+)/i)
      if (motherMatch) {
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

  // 12. Place of Birth / Address
  const pobTable = cleanRaw.match(/(?:PLACE\s*OF\s*BIRTH|জন্মস্থান)[:\s]+([A-Za-z\u0980-\u09FF]{3,25})/i)
  if (pobTable) {
    result.address = pobTable[1].trim()
  } else {
    const pobMatch = cleanRaw.match(/(?:Place\s*of\s*Birth|জন্মস্থান)[:\s.\-]+([^\r\n]+)/i)
    if (pobMatch) {
      let pob = pobMatch[1].replace(/(?:Mother|Father|Nationality|মাতা|পিতা|জাতীয়তা).*$/i, '').trim()
      pob = pob.replace(/[^A-Za-z\u0980-\u09FF\s,\.\-]/g, '').trim()
      if (pob.length >= 3) {
        result.address = pob
      }
    } else {
      const addrMatch = cleanRaw.match(/(?:Address|ঠিকানা)[:\s.\-]+([A-Za-z\u0980-\u09FF0-9\.\s,\/\-]{6,80})/i)
      if (addrMatch) {
        result.address = addrMatch[1].split(/\r?\n/)[0].trim()
      }
    }
  }

  // 13. Issuing Office / Organization
  if (!result.institution) {
    const officeTable = cleanRaw.match(/REGISTRATION\s*OFFICE[:\s]+([A-Za-z\u0980-\u09FF\s]{4,35}?)(?:ISSUANCE|\r|\n)/i)
    if (officeTable && !/ISSUANCE|DATE/i.test(officeTable[1])) {
      result.institution = officeTable[1].trim()
    } else {
      const officeMatch = cleanRaw.match(/(?:REGISTRATION\s*OFFICE|নিবন্ধন\s*কার্যালয়|নিবন্ধন\s*অফিস)[:\s.\-]+([^\r\n]+)/i)
      if (officeMatch) {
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
  if (busMatch) {
    result.business_name = busMatch[1].split(/\r?\n/)[0].trim()
  }

  // Set default status
  result.status = result.id_number || result.roll ? 'যাচাইকৃত (Verified by OCR)' : 'স্ক্যান সম্পন্ন (Review Required)'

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

async function executeJavaScriptOCR(
  imageBuffer: Buffer,
  docType?: string
): Promise<{ success: boolean; document: ParsedDocumentData; rawText: string; error?: string }> {
  try {
    const tessDir = findLocalTessDataDir()
    let recognizedText = ''
    let confidence = 0

    const MAX_INPUT_PIXELS = 25_000_000 // Guard against decompression bombs (e.g. 5000x5000)
    const metadata = await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata().catch(() => null)
    if (!metadata || !metadata.width || !metadata.height) {
      return {
        success: false,
        document: { doc_title: 'Unreadable image', confidence: 0 },
        rawText: '',
      }
    }
    if (metadata.width * metadata.height > MAX_INPUT_PIXELS) {
      return {
        success: false,
        document: { doc_title: 'Image dimensions exceed safe limit', confidence: 0 },
        rawText: '',
      }
    }
    const isColored = metadata.channels !== undefined && metadata.channels >= 3

    // Strategy 1: Green channel extraction for colored watermarked documents (capped at 1800px for speed + accuracy)
    if (docType === 'educational_transcript' || isColored) {
      try {
        const width = metadata.width
        const targetWidth = Math.min(1800, Math.max(width, Math.round(width * Math.min(2.0, 1800 / width))))
        const greenBuffer = await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
          .extractChannel('green')
          .resize(targetWidth, undefined, { withoutEnlargement: width >= 1800 })
          .linear(1.5, -30)
          .toBuffer()

        const greenRes = await recognizeWithSharedWorker(['eng', 'ben'], tessDir, greenBuffer)
        if (greenRes && greenRes.text.trim().length > 30) {
          recognizedText = greenRes.text
          confidence = greenRes.confidence
        }
      } catch (greenErr) {
        console.warn('Green channel OCR attempt skipped:', greenErr instanceof Error ? greenErr.message : 'unknown')
      }
    }

    // Strategy 2: Standard grayscale/normalize
    if (!recognizedText || recognizedText.trim().length < 30) {
      let processedBuffer = imageBuffer
      try {
        const width = metadata.width
        const height = metadata.height
        let sharpPipeline = sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
        if (width > 1800) {
          sharpPipeline = sharpPipeline.resize(1800, undefined, { withoutEnlargement: true })
        } else if (width > 0 && width < 1100) {
          const scale = Math.max(1.4, Math.min(2.0, 1400 / width))
          sharpPipeline = sharpPipeline.resize(Math.round(width * scale), Math.round(height * scale), {
            kernel: 'lanczos3',
          })
        }
        processedBuffer = await sharpPipeline.grayscale().normalize().toBuffer()
      } catch (sharpErr) {
        console.warn('Sharp image preprocessing skipped:', sharpErr instanceof Error ? sharpErr.message : 'unknown')
        processedBuffer = imageBuffer
      }

      try {
        const stdRes = await recognizeWithSharedWorker(['eng', 'ben'], tessDir, processedBuffer)
        if (stdRes && stdRes.text.length > recognizedText.length) {
          recognizedText = stdRes.text
          confidence = stdRes.confidence
        }
      } catch (stdErr) {
        console.warn('Standard OCR attempt failed:', stdErr instanceof Error ? stdErr.message : 'unknown')
      }
    }

    // Parse the actual text read from the image
    const parsed = parseDocumentText(recognizedText, docType)
    parsed.confidence = Math.round(confidence)

    // Strategy 3: Targeted Roll & Reg box crop for Admit Cards
    if (
      (docType === 'educational_transcript' || /admit|certificate|secondary|intermediate|roll|reg/i.test(recognizedText)) &&
      (!parsed.roll || !parsed.reg_no) &&
      metadata.width && metadata.height
    ) {
      try {
        const left = Math.round(metadata.width * 0.65)
        const top = Math.round(metadata.height * 0.30)
        const width = Math.min(Math.round(metadata.width * 0.33), metadata.width - left)
        const height = Math.min(Math.round(metadata.height * 0.28), metadata.height - top)

        if (width > 50 && height > 30) {
          const cropped = await sharp(imageBuffer, { limitInputPixels: MAX_INPUT_PIXELS })
            .extract({ left, top, width, height })
            .grayscale()
            .normalize()
            .toBuffer()

          const cropRes = await recognizeWithSharedWorker(['eng'], tessDir, cropped)
          if (cropRes) {
            const cropText = cropRes.text
            if (!parsed.roll) {
              const rollMatch = cropText.match(/(?:Roll|রোল)\s*(?:No\.?|Number)?[:\s.\-c=\|]+([0-9]{5,8})/i) || cropText.match(/\b\d{6}\b/)
              if (rollMatch) {
                parsed.roll = rollMatch[1] || rollMatch[0]
              }
            }
            if (!parsed.reg_no) {
              const regMatch = cropText.match(/(?:Reg|রেজি)\s*(?:No\.?|Number)?[:\s.\-c=\|]+([0-9]{8,12})/i) || cropText.match(/\b\d{10}\b/)
              if (regMatch) {
                parsed.reg_no = regMatch[1] || regMatch[0]
              }
            }
          }
        }
      } catch (cropErr) {
        console.warn('Targeted Roll/Reg box crop skipped:', cropErr instanceof Error ? cropErr.message : 'unknown')
      }
    }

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
      },
      rawText: '',
      error: err?.message || 'JavaScript OCR recognition failed',
    }
  }
}

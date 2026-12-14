export type FieldVerificationStatus =
  | 'verified'
  | 'needs_verification'
  | 'low_confidence'
  | 'invalid'

export interface FieldExtraction {
  value: string
  rawValue?: string
  confidence: number
  status: FieldVerificationStatus
  verified: boolean
  warnings?: string[]
}

export interface ValidationResult {
  valid: boolean
  normalized: string
  rawValue: string
  corrected: boolean
  warnings: string[]
  formatLabel?: string
}

export interface Td3MrzResult {
  detected: boolean
  line1: string
  line2: string
  documentType: string
  issuingCountry: string
  surname: string
  givenNames: string
  fullName: string
  passportNumber: string
  passportNumberCheckValid: boolean
  nationality: string
  dateOfBirth: string // YYYY-MM-DD
  dateOfBirthRaw: string // YYMMDD
  dobCheckValid: boolean
  sex: 'M' | 'F' | 'X' | ''
  expiryDate: string // YYYY-MM-DD
  expiryDateRaw: string // YYMMDD
  expiryCheckValid: boolean
  personalNumber: string
  personalNumberCheckValid: boolean
  compositeCheckValid: boolean
  allChecksValid: boolean
  warnings: string[]
}

export interface PassportReconciliation {
  mismatches: Array<{
    field: string
    visualValue: string
    mrzValue: string
    message: string
  }>
  warnings: string[]
}

const BENGALI_TO_ASCII_DIGITS: Record<string, string> = {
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

/**
 * Converts Bengali digits (০-৯) to ASCII digits (0-9) without altering other characters.
 */
export function banglaDigitsToAscii(input: string): string {
  return input.replace(/[০-৯]/g, (ch) => BENGALI_TO_ASCII_DIGITS[ch] ?? ch)
}

/**
 * Context-aware OCR normalization ONLY for strictly numeric character slots
 * (e.g. NID digits, Roll/Registration digits, Passport numeric suffix).
 * Never reverses digits, never fabricates missing digits, and preserves the original raw token.
 */
export function normalizeNumericSlot(raw: string): { normalized: string; corrected: boolean } {
  const withAsciiDigits = banglaDigitsToAscii(raw)
  const map: Record<string, string> = {
    O: '0',
    o: '0',
    D: '0',
    Q: '0',
    I: '1',
    l: '1',
    '|': '1',
    '!': '1',
    Z: '2',
    z: '2',
    S: '5',
    s: '5',
    G: '6',
    b: '6',
    B: '8',
  }

  let normalized = ''
  let corrected = false
  for (const ch of withAsciiDigits) {
    if (ch >= '0' && ch <= '9') {
      normalized += ch
    } else if (ch in map) {
      normalized += map[ch]
      corrected = true
    } else if (ch === ' ' || ch === '-' || ch === '\u00A0') {
      // Ignore spacing/hyphen separators inside printed numbers (e.g. Smart NID "123 456 7890")
      continue
    } else {
      normalized += ch
    }
  }
  return { normalized, corrected }
}

/**
 * Context-aware OCR normalization ONLY for strictly uppercase ASCII letter slots
 * (e.g. Bangladesh Passport 1-2 letter prefix like "A", "EF", "EB").
 */
export function normalizeAlphaSlot(raw: string): { normalized: string; corrected: boolean } {
  const upper = banglaDigitsToAscii(raw).toUpperCase()
  const map: Record<string, string> = {
    '0': 'O',
    '1': 'I',
    '5': 'S',
    '8': 'B',
    '2': 'Z',
    '6': 'G',
  }
  let normalized = ''
  let corrected = false
  for (const ch of upper) {
    if (ch >= 'A' && ch <= 'Z') {
      normalized += ch
    } else if (ch in map) {
      normalized += map[ch]
      corrected = true
    } else {
      normalized += ch
    }
  }
  return { normalized, corrected }
}

/**
 * Validates a Bangladeshi National Identity (NID) number.
 * Official formats:
 * - 10 digits: Smart NID (often printed as "123 456 7890")
 * - 13 digits: Old Laminated NID
 * - 17 digits: 4-digit birth year (1900-2099) + 13-digit Old NID
 * Rejects invalid lengths (e.g. 11, 12, 14, 15, 16) and non-numeric garbage.
 */
export function validateNidNumber(raw: string): ValidationResult {
  const trimmed = raw.trim()
  const { normalized, corrected } = normalizeNumericSlot(trimmed)
  const warnings: string[] = []

  if (!/^\d+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      rawValue: trimmed,
      corrected,
      warnings: ['NID number contains invalid non-numeric characters. Please verify against the card.'],
    }
  }

  if (corrected) {
    warnings.push(`Normalized ambiguous OCR characters from "${trimmed}" — please verify every digit.`)
  }

  if (normalized.length === 10) {
    return {
      valid: true,
      normalized,
      rawValue: trimmed,
      corrected,
      warnings,
      formatLabel: 'Smart NID (10-digit)',
    }
  }

  if (normalized.length === 13) {
    return {
      valid: true,
      normalized,
      rawValue: trimmed,
      corrected,
      warnings,
      formatLabel: 'Old NID (13-digit)',
    }
  }

  if (normalized.length === 17) {
    const yearPrefix = Number(normalized.slice(0, 4))
    const currentYear = new Date().getFullYear()
    if (yearPrefix < 1900 || yearPrefix > currentYear) {
      return {
        valid: false,
        normalized,
        rawValue: trimmed,
        corrected,
        warnings: [
          ...warnings,
          `17-digit NID prefix "${normalized.slice(0, 4)}" is not a plausible birth year.`,
        ],
      }
    }
    return {
      valid: true,
      normalized,
      rawValue: trimmed,
      corrected,
      warnings,
      formatLabel: 'Full NID (17-digit)',
    }
  }

  return {
    valid: false,
    normalized,
    rawValue: trimmed,
    corrected,
    warnings: [
      ...warnings,
      `NID must be 10, 13, or 17 digits (got ${normalized.length}). Do not trust without manual check.`,
    ],
  }
}

/**
 * Validates a Bangladeshi Passport / e-Passport number.
 * Official Bangladesh formats:
 * - e-Passport: 1 uppercase letter + 8 digits (e.g. A01234567, B01234567) OR 2 uppercase letters + 7 digits (e.g. EF0123456, EB1234567)
 * - Older MRP: 2 uppercase letters + 7 digits (e.g. BA0123456, AG1234567)
 * Total length: 9 characters matching ^[A-Z]{1,2}\d{7,8}$ with total length 8-9.
 */
export function validatePassportNumber(raw: string): ValidationResult {
  const cleanedRaw = raw.trim().replace(/[\s\-]+/g, '')
  const trimmed = cleanedRaw.toUpperCase()
  const warnings: string[] = []

  if (trimmed.length < 8 || trimmed.length > 9) {
    return {
      valid: false,
      normalized: trimmed,
      rawValue: raw.trim(),
      corrected: false,
      warnings: [
        `Passport number must be 8–9 characters (got ${trimmed.length}). Please verify against passport bio page.`,
      ],
    }
  }

  // Determine prefix length:
  // Bangladesh e-Passports are 1 letter + 8 digits (e.g. A01234567) OR 2 letters + 7 digits (e.g. EF0123456).
  // Treat as 2-letter prefix only when char[1] is an actual letter (not a digit like '0' in A01234567).
  const hasTwoLetterPrefix =
    trimmed.length === 9 &&
    /^[A-Z015826][A-Z][0-9OoIl|!ZzSsGgBb]{7}$/i.test(cleanedRaw)

  const prefixLen = hasTwoLetterPrefix ? 2 : 1
  const rawPrefix = cleanedRaw.slice(0, prefixLen)
  const rawSuffix = cleanedRaw.slice(prefixLen)

  const prefixNorm = normalizeAlphaSlot(rawPrefix)
  const suffixNorm = normalizeNumericSlot(rawSuffix)
  const normalized = `${prefixNorm.normalized}${suffixNorm.normalized}`
  const corrected = prefixNorm.corrected || suffixNorm.corrected

  if (corrected) {
    warnings.push(
      `Normalized ambiguous OCR characters from "${raw.trim()}" to "${normalized}" — please verify carefully.`
    )
  }

  const isValidFormat = /^[A-Z]{1,2}\d{7,8}$/.test(normalized) && (normalized.length === 8 || normalized.length === 9)
  if (!isValidFormat) {
    return {
      valid: false,
      normalized,
      rawValue: raw.trim(),
      corrected,
      warnings: [
        ...warnings,
        'Passport number does not match standard format (1-2 letters followed by 7-8 digits).',
      ],
    }
  }

  return {
    valid: true,
    normalized,
    rawValue: raw.trim(),
    corrected,
    warnings,
    formatLabel: prefixLen === 1 ? 'e-Passport (1 letter + 8 digits)' : 'Passport (2 letters + 7 digits)',
  }
}

/**
 * Validates a 17-digit Bangladesh Birth Registration Number (BDRIS).
 */
export function validateBirthRegNumber(raw: string): ValidationResult {
  const trimmed = raw.trim()
  const { normalized, corrected } = normalizeNumericSlot(trimmed)
  const warnings: string[] = []

  if (corrected) {
    warnings.push(`Normalized ambiguous OCR characters from "${trimmed}".`)
  }

  const yearPrefix = Number(normalized.slice(0, 4))
  const currentYear = new Date().getFullYear()
  const valid =
    /^\d{17}$/.test(normalized) && yearPrefix >= 1900 && yearPrefix <= currentYear

  if (!valid) {
    warnings.push(
      `Birth registration number must be 17 digits starting with a valid birth year (got ${normalized.length} chars).`
    )
  }

  return {
    valid,
    normalized,
    rawValue: trimmed,
    corrected,
    warnings,
    formatLabel: valid ? 'BDRIS (17-digit)' : undefined,
  }
}

/**
 * Validates an examination Roll Number (5-8 digits) or Registration Number (6-12 digits).
 */
export function validateExamNumber(
  raw: string,
  kind: 'roll' | 'reg_no'
): ValidationResult {
  const trimmed = raw.trim()
  const { normalized, corrected } = normalizeNumericSlot(trimmed)
  const warnings: string[] = []

  if (corrected) {
    warnings.push(`Normalized ambiguous OCR characters from "${trimmed}".`)
  }

  const minLen = kind === 'roll' ? 5 : 6
  const maxLen = kind === 'roll' ? 8 : 12
  const valid =
    /^\d+$/.test(normalized) && normalized.length >= minLen && normalized.length <= maxLen

  if (!valid) {
    warnings.push(
      `${kind === 'roll' ? 'Roll' : 'Registration'} number should be ${minLen}-${maxLen} digits (got ${normalized.length}).`
    )
  }

  return {
    valid,
    normalized,
    rawValue: trimmed,
    corrected,
    warnings,
  }
}

// ─── ICAO 9303 TD3 PASSPORT MRZ PARSER & CHECK-DIGIT VERIFIER ────────────────

const MRZ_WEIGHTS = [7, 3, 1] as const

function mrzCharValue(ch: string): number {
  if (ch === '<') return 0
  const code = ch.charCodeAt(0)
  if (code >= 48 && code <= 57) return code - 48 // 0-9
  if (code >= 65 && code <= 90) return code - 55 // A=10 .. Z=35
  return -1
}

/**
 * Computes the official ICAO 9303 Mod-10 check digit (weights 7, 3, 1 repeating).
 * Returns -1 if the input contains an invalid MRZ character.
 */
export function computeIcaoCheckDigit(field: string): number {
  let sum = 0
  for (let i = 0; i < field.length; i++) {
    const val = mrzCharValue(field[i]!)
    if (val < 0) return -1
    sum += val * MRZ_WEIGHTS[i % 3]!
  }
  return sum % 10
}

function parseMrzDate(yymmdd: string, isExpiry: boolean): string {
  if (!/^\d{6}$/.test(yymmdd)) return ''
  const yy = Number(yymmdd.slice(0, 2))
  const mm = Number(yymmdd.slice(2, 4))
  const dd = Number(yymmdd.slice(4, 6))
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31) return ''

  const currentYY = new Date().getFullYear() % 100
  let yyyy: number
  if (isExpiry) {
    // Expiry dates are typically 2000-2099
    yyyy = 2000 + yy
  } else {
    // Birth dates: if yy <= currentYY => 20yy, else 19yy
    yyyy = yy <= currentYY ? 2000 + yy : 1900 + yy
  }
  return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
}

/**
 * Cleans an OCR candidate MRZ line: strips spaces, uppercases, normalizes common filler noise.
 */
function cleanMrzLineCandidate(line: string): string {
  return banglaDigitsToAscii(line)
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[«‹]/g, '<')
    .replace(/[^A-Z0-9<]/g, '')
}

/**
 * Detects, parses, and verifies a 2-line 44-character ICAO 9303 TD3 Passport MRZ
 * from raw OCR text. Never fabricates missing characters.
 */
export function parseAndVerifyTd3Mrz(rawText: string): Td3MrzResult | null {
  const lines = rawText
    .split(/\r?\n/)
    .map(cleanMrzLineCandidate)
    .filter((l) => l.length >= 38)

  let line1 = ''
  let line2 = ''

  for (let i = 0; i < lines.length - 1; i++) {
    const l1 = lines[i]!
    const l2 = lines[i + 1]!
    // Line 1 starts with P< (or P followed by doc subtype & 3-letter country code) and contains <<
    if (/^P[A-Z<][A-Z]{3}/.test(l1) && l1.includes('<<') && l2.length >= 42) {
      line1 = l1.slice(0, 44).padEnd(44, '<')
      line2 = l2.slice(0, 44)
      break
    }
  }

  if (!line1 || line2.length < 44) {
    return null
  }

  const warnings: string[] = []

  // Line 1: pos 0-1 doc type, 2-4 issuing country, 5-43 surname<<given<names
  const documentType = line1.slice(0, 2).replace(/<+$/g, '')
  const issuingCountry = line1.slice(2, 5).replace(/<+$/g, '')
  const namesRaw = line1.slice(5, 44)
  const [rawSurname = '', rawGiven = ''] = namesRaw.split('<<')
  const surname = rawSurname.replace(/<+/g, ' ').trim()
  const givenNames = rawGiven.replace(/<+/g, ' ').trim()
  const fullName = [givenNames, surname].filter(Boolean).join(' ').trim()

  // Line 2:
  // 0-8: passport number (9 chars)
  // 9: passport number check digit
  // 10-12: nationality (3 chars)
  // 13-18: DOB (YYMMDD)
  // 19: DOB check digit
  // 20: Sex (M/F/<)
  // 21-26: Expiry date (YYMMDD)
  // 27: Expiry check digit
  // 28-41: Personal number (14 chars)
  // 42: Personal number check digit
  // 43: Composite check digit over (0-9 + 13-19 + 21-42)
  const rawPassportField = line2.slice(0, 9)
  const passportCheckChar = line2[9]!
  const nationality = line2.slice(10, 13).replace(/<+$/g, '')
  const dobRaw = line2.slice(13, 19)
  const dobCheckChar = line2[19]!
  const sexRaw = line2[20]!
  const expiryRaw = line2.slice(21, 27)
  const expiryCheckChar = line2[27]!
  const personalField = line2.slice(28, 42)
  const personalCheckChar = line2[42]!
  const compositeCheckChar = line2[43]!

  const passportNumber = rawPassportField.replace(/<+$/g, '')
  const passportCheckExpected = computeIcaoCheckDigit(rawPassportField)
  const passportNumberCheckValid =
    passportCheckExpected >= 0 && String(passportCheckExpected) === passportCheckChar

  const dobCheckExpected = computeIcaoCheckDigit(dobRaw)
  const dobCheckValid = dobCheckExpected >= 0 && String(dobCheckExpected) === dobCheckChar

  const expiryCheckExpected = computeIcaoCheckDigit(expiryRaw)
  const expiryCheckValid =
    expiryCheckExpected >= 0 && String(expiryCheckExpected) === expiryCheckChar

  const personalEmpty = /^<+$/.test(personalField)
  const personalCheckExpected = computeIcaoCheckDigit(personalField)
  const personalNumberCheckValid =
    (personalEmpty && (personalCheckChar === '<' || personalCheckChar === '0')) ||
    (personalCheckExpected >= 0 && String(personalCheckExpected) === personalCheckChar)

  const compositeInput = `${line2.slice(0, 10)}${line2.slice(13, 20)}${line2.slice(21, 43)}`
  const compositeExpected = computeIcaoCheckDigit(compositeInput)
  const compositeCheckValid =
    compositeExpected >= 0 && String(compositeExpected) === compositeCheckChar

  if (!passportNumberCheckValid) {
    warnings.push('MRZ passport number check digit failed — possible OCR digit misread.')
  }
  if (!dobCheckValid) {
    warnings.push('MRZ date of birth check digit failed.')
  }
  if (!expiryCheckValid) {
    warnings.push('MRZ expiry date check digit failed.')
  }
  if (!compositeCheckValid) {
    warnings.push('MRZ composite check digit failed — please verify all passport fields.')
  }

  const allChecksValid =
    passportNumberCheckValid && dobCheckValid && expiryCheckValid && compositeCheckValid

  const sex: 'M' | 'F' | 'X' | '' =
    sexRaw === 'M' || sexRaw === 'F' ? sexRaw : sexRaw === '<' ? 'X' : ''

  return {
    detected: true,
    line1,
    line2,
    documentType,
    issuingCountry,
    surname,
    givenNames,
    fullName,
    passportNumber,
    passportNumberCheckValid,
    nationality,
    dateOfBirth: parseMrzDate(dobRaw, false),
    dateOfBirthRaw: dobRaw,
    dobCheckValid,
    sex,
    expiryDate: parseMrzDate(expiryRaw, true),
    expiryDateRaw: expiryRaw,
    expiryCheckValid,
    personalNumber: personalField.replace(/<+$/g, ''),
    personalNumberCheckValid,
    compositeCheckValid,
    allChecksValid,
    warnings,
  }
}

/**
 * Compares visually printed passport fields against ICAO 9303 MRZ fields.
 * Flags mismatches for user verification without silently overwriting conflicts.
 */
export function reconcilePassportWithMrz(
  visual: {
    passport_number?: string
    full_name_en?: string
    dob?: string
    valid_till?: string
    sex?: string
  },
  mrz: Td3MrzResult
): PassportReconciliation {
  const mismatches: PassportReconciliation['mismatches'] = []
  const warnings: string[] = [...mrz.warnings]

  if (visual.passport_number && mrz.passportNumber) {
    const vNorm = visual.passport_number.replace(/\s+/g, '').toUpperCase()
    const mNorm = mrz.passportNumber.replace(/\s+/g, '').toUpperCase()
    if (vNorm !== mNorm) {
      const message = `Passport number mismatch: visual "${vNorm}" vs MRZ "${mNorm}". Please verify against the passport.`
      mismatches.push({
        field: 'passport_number',
        visualValue: vNorm,
        mrzValue: mNorm,
        message,
      })
      warnings.push(message)
    }
  }

  if (visual.full_name_en && mrz.fullName) {
    const normalizeName = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '')
    const vName = normalizeName(visual.full_name_en)
    const mName = normalizeName(mrz.fullName)
    // Also accept Surname + GivenNames order
    const mAlt = normalizeName(`${mrz.surname} ${mrz.givenNames}`)
    if (vName && mName && vName !== mName && vName !== mAlt) {
      const message = `Name mismatch: visual "${visual.full_name_en}" vs MRZ "${mrz.fullName}".`
      mismatches.push({
        field: 'full_name_en',
        visualValue: visual.full_name_en,
        mrzValue: mrz.fullName,
        message,
      })
      warnings.push(message)
    }
  }

  return { mismatches, warnings }
}

// ─── CONFIDENCE-BASED FIELD EXTRACTION BUILDER ───────────────────────────────

/**
 * Builds a structured per-field confidence and verification status object.
 * Rules:
 * - Invalid format OR conflict => status = 'invalid', verified = false
 * - High confidence (>= 0.85) + valid format + no warnings => status = 'verified', verified = true
 * - Medium confidence (0.65–0.84) OR valid with normalization warnings => status = 'needs_verification', verified = false
 * - Low confidence (< 0.65) => status = 'low_confidence', verified = false
 */
export function buildFieldExtraction(params: {
  value: string
  rawValue?: string
  confidence: number // 0.0 to 1.0
  formatValid: boolean
  warnings?: string[]
  hasConflict?: boolean
}): FieldExtraction {
  const clampedConfidence = Math.max(0, Math.min(1, Number(params.confidence.toFixed(2))))
  const warnings = [...(params.warnings ?? [])]

  if (!params.formatValid || params.hasConflict) {
    return {
      value: params.value,
      rawValue: params.rawValue && params.rawValue !== params.value ? params.rawValue : undefined,
      confidence: clampedConfidence,
      status: 'invalid',
      verified: false,
      warnings: warnings.length > 0 ? warnings : ['Format validation failed — manual verification required.'],
    }
  }

  if (clampedConfidence < 0.65) {
    warnings.push('Low OCR confidence — please verify against the uploaded document or upload a clearer image.')
    return {
      value: params.value,
      rawValue: params.rawValue && params.rawValue !== params.value ? params.rawValue : undefined,
      confidence: clampedConfidence,
      status: 'low_confidence',
      verified: false,
      warnings,
    }
  }

  if (clampedConfidence < 0.85 || warnings.length > 0) {
    return {
      value: params.value,
      rawValue: params.rawValue && params.rawValue !== params.value ? params.rawValue : undefined,
      confidence: clampedConfidence,
      status: 'needs_verification',
      verified: false,
      warnings: warnings.length > 0 ? warnings : ['Medium confidence — please double-check this field.'],
    }
  }

  return {
    value: params.value,
    rawValue: params.rawValue && params.rawValue !== params.value ? params.rawValue : undefined,
    confidence: clampedConfidence,
    status: 'verified',
    verified: true,
  }
}

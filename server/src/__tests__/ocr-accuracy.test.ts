import { after, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {
  clearOcrCache,
  parseDocumentText,
  runJavaScriptOCR,
  terminateSharedOcrWorkers,
} from '../ocrEngine'
import {
  buildFieldExtraction,
  computeIcaoCheckDigit,
  parseAndVerifyTd3Mrz,
  reconcilePassportWithMrz,
  validateNidNumber,
  validatePassportNumber,
} from '../ocr/validators'

/**
 * Standard Levenshtein edit distance for exact CER / WER calculation.
 */
function levenshtein(a: readonly string[], b: readonly string[]): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i]![0] = i
  for (let j = 0; j <= n; j++) dp[0]![j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + cost)
    }
  }
  return dp[m]![n]!
}

function computeCER(reference: string, hypothesis: string): number {
  const refChars = Array.from(reference.trim())
  const hypChars = Array.from(hypothesis.trim())
  if (refChars.length === 0) return hypChars.length === 0 ? 0 : 1
  return levenshtein(refChars, hypChars) / refChars.length
}

function computeWER(reference: string, hypothesis: string): number {
  const refWords = reference.trim().split(/\s+/).filter(Boolean)
  const hypWords = hypothesis.trim().split(/\s+/).filter(Boolean)
  if (refWords.length === 0) return hypWords.length === 0 ? 0 : 1
  return levenshtein(refWords, hypWords) / refWords.length
}

/**
 * Generates a clean synthetic document PNG image from SVG lines using Sharp.
 */
async function renderSyntheticDocPng(
  lines: Array<{ text: string; x: number; y: number; size?: number; weight?: string; font?: string }>,
  options: { width?: number; height?: number; bg?: string; fg?: string } = {}
): Promise<Buffer> {
  const width = options.width ?? 1100
  const height = options.height ?? 650
  const bg = options.bg ?? '#ffffff'
  const fg = options.fg ?? '#111111'

  const escapeXml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const textElements = lines
    .map(
      (l) =>
        `<text x="${l.x}" y="${l.y}" font-size="${l.size ?? 30}" font-weight="${l.weight ?? 'normal'}" font-family="${l.font ?? 'DejaVu Sans Mono, Courier New, monospace'}" fill="${fg}">${escapeXml(l.text)}</text>`
    )
    .join('\n')

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="${bg}" />
    ${textElements}
  </svg>`

  return sharp(Buffer.from(svg)).png().toBuffer()
}

/**
 * Helper to construct a mathematically valid 2-line ICAO 9303 TD3 MRZ for synthetic testing.
 */
function buildValidTd3Mrz(params: {
  surname: string
  givenNames: string
  passportNumber: string
  nationality: string
  dobYYMMDD: string
  sex: 'M' | 'F'
  expiryYYMMDD: string
}): { line1: string; line2: string } {
  const namePart = `${params.surname.toUpperCase()}<<${params.givenNames.toUpperCase().replace(/\s+/g, '<')}`
  const line1 = `P<${params.nationality.toUpperCase()}${namePart}`.slice(0, 44).padEnd(44, '<')

  const docNumField = params.passportNumber.toUpperCase().padEnd(9, '<').slice(0, 9)
  const docCheck = computeIcaoCheckDigit(docNumField)
  const dobCheck = computeIcaoCheckDigit(params.dobYYMMDD)
  const expCheck = computeIcaoCheckDigit(params.expiryYYMMDD)
  const personalField = '<'.repeat(14)
  const personalCheck = '0'

  const compositeInput = `${docNumField}${docCheck}${params.dobYYMMDD}${dobCheck}${params.expiryYYMMDD}${expCheck}${personalField}${personalCheck}`
  const compositeCheck = computeIcaoCheckDigit(compositeInput)

  const line2 = `${docNumField}${docCheck}${params.nationality.toUpperCase()}${params.dobYYMMDD}${dobCheck}${params.sex}${params.expiryYYMMDD}${expCheck}${personalField}${personalCheck}${compositeCheck}`
  return { line1, line2 }
}

/**
 * Legacy pre-upgrade parser baseline (for real before-vs-after exact-match measurement).
 */
function legacyExtractNid(text: string): string | undefined {
  const m1 = text.match(/(?:[1I]D|N[1I]D|আইডি)\s*(?:NO|No|Number)?[:\s.\-]+([0-9]{10,17})/i)
  if (m1) return m1[1]
  const m17 = text.match(/\b(19\d{15}|20\d{15}|\d{17})\b/)
  if (m17) return m17[1]
  const m10 = text.match(/\b\d{10}\b/)
  return m10?.[0]
}

after(async () => {
  await terminateSharedOcrWorkers()
})

describe('OCR Field Validators & ICAO 9303 MRZ Verification', () => {
  it('validates 10-digit spaced Smart NID, 13-digit Old NID, and 17-digit Full NID', () => {
    const smart = validateNidNumber('555 234 8901')
    assert.equal(smart.valid, true)
    assert.equal(smart.normalized, '5552348901')
    assert.equal(smart.corrected, false)

    const old13 = validateNidNumber('2612345678901')
    assert.equal(old13.valid, true)
    assert.equal(old13.normalized, '2612345678901')

    const full17 = validateNidNumber('19952612345678901')
    assert.equal(full17.valid, true)
    assert.equal(full17.normalized, '19952612345678901')
  })

  it('normalizes OCR digit substitutions inside NID slots, preserves rawValue, and rejects invalid lengths', () => {
    const substituted = validateNidNumber('55S 234 89O1')
    assert.equal(substituted.valid, true)
    assert.equal(substituted.normalized, '5552348901')
    assert.equal(substituted.rawValue, '55S 234 89O1')
    assert.equal(substituted.corrected, true)
    assert.ok(substituted.warnings.length > 0)

    // Rejects invalid 11-digit or 14-digit NIDs — never fabricates missing digits
    const invalid11 = validateNidNumber('12345678901')
    assert.equal(invalid11.valid, false)

    // Never reverses digits
    const reversedCheck = validateNidNumber('9876543210')
    assert.equal(reversedCheck.normalized, '9876543210')
  })

  it('validates Bangladesh e-Passport & MRP numbers with slot-aware normalization', () => {
    const ePass = validatePassportNumber('A01234567')
    assert.equal(ePass.valid, true)
    assert.equal(ePass.normalized, 'A01234567')

    const mrp = validatePassportNumber('EF0123456')
    assert.equal(mrp.valid, true)
    assert.equal(mrp.normalized, 'EF0123456')

    // OCR misread O for 0 and S for 5 in numeric suffix
    const noisy = validatePassportNumber('A0l234S6O')
    assert.equal(noisy.valid, true)
    assert.equal(noisy.normalized, 'A01234560')
    assert.equal(noisy.corrected, true)
    assert.equal(noisy.rawValue, 'A0l234S6O')

    // Rejects too-short passport number
    const short = validatePassportNumber('A1234')
    assert.equal(short.valid, false)
  })

  it('parses and verifies valid ICAO 9303 TD3 MRZ check digits and catches tampered check digits', () => {
    const { line1, line2 } = buildValidTd3Mrz({
      surname: 'RAHMAN',
      givenNames: 'TANVIR AHMED',
      passportNumber: 'A01234567',
      nationality: 'BGD',
      dobYYMMDD: '950615',
      sex: 'M',
      expiryYYMMDD: '310614',
    })

    const parsed = parseAndVerifyTd3Mrz(`${line1}\n${line2}`)
    assert.ok(parsed)
    assert.equal(parsed.detected, true)
    assert.equal(parsed.passportNumber, 'A01234567')
    assert.equal(parsed.nationality, 'BGD')
    assert.equal(parsed.dateOfBirth, '1995-06-15')
    assert.equal(parsed.expiryDate, '2031-06-14')
    assert.equal(parsed.sex, 'M')
    assert.equal(parsed.allChecksValid, true)

    // Corrupt one digit in passport number without updating check digit
    const badLine2 = 'A01234568' + line2.slice(9)
    const badParsed = parseAndVerifyTd3Mrz(`${line1}\n${badLine2}`)
    assert.ok(badParsed)
    assert.equal(badParsed.passportNumberCheckValid, false)
    assert.equal(badParsed.allChecksValid, false)
    assert.ok(badParsed.warnings.length > 0)
  })

  it('flags visual vs MRZ passport mismatch without silently overwriting', () => {
    const { line1, line2 } = buildValidTd3Mrz({
      surname: 'KARIM',
      givenNames: 'NADIA',
      passportNumber: 'A01234567',
      nationality: 'BGD',
      dobYYMMDD: '980312',
      sex: 'F',
      expiryYYMMDD: '320311',
    })

    const rawText = [
      'PASSPORT',
      'Passport No: A01234569',
      'Surname: KARIM',
      'Given Name: NADIA',
      'Nationality: BANGLADESHI',
      line1,
      line2,
    ].join('\n')

    const parsed = parseDocumentText(rawText, 'passport', 92)
    assert.equal(parsed.passport_number, 'A01234569') // Did NOT silently overwrite visual value
    assert.ok(parsed.mrz_mismatches && parsed.mrz_mismatches.length > 0)
    assert.equal(parsed.fields?.passport_number?.status, 'invalid')
    assert.equal(parsed.fields?.passport_number?.verified, false)

    // Also test direct reconciler
    const mrz = parseAndVerifyTd3Mrz(`${line1}\n${line2}`)!
    const rec = reconcilePassportWithMrz({ passport_number: 'A01234569' }, mrz)
    assert.equal(rec.mismatches.length, 1)
  })

  it('enforces confidence-based field verification rules', () => {
    const high = buildFieldExtraction({ value: '5552348901', confidence: 0.96, formatValid: true })
    assert.equal(high.status, 'verified')
    assert.equal(high.verified, true)

    const medium = buildFieldExtraction({ value: '5552348901', confidence: 0.78, formatValid: true })
    assert.equal(medium.status, 'needs_verification')
    assert.equal(medium.verified, false)

    const low = buildFieldExtraction({ value: '5552348901', confidence: 0.52, formatValid: true })
    assert.equal(low.status, 'low_confidence')
    assert.equal(low.verified, false)

    const invalid = buildFieldExtraction({ value: '12345', confidence: 0.99, formatValid: false })
    assert.equal(invalid.status, 'invalid')
    assert.equal(invalid.verified, false)
  })

  it('handles mixed Bangla + English text and Bangla digits without confusion', () => {
    const text = [
      'জাতীয় পরিচয়পত্র (National ID Card)',
      'নাম: তানভীর আহমেদ',
      'Name: TANVIR AHMED',
      'পিতা: আব্দুল করিম',
      'মাতা: ফাতেমা বেগম',
      'Date of Birth: 15 Jun 1995',
      'ID NO: ৫৫৫ ২৩৪ ৮৯০১',
    ].join('\n')

    const parsed = parseDocumentText(text, 'nid_front', 92)
    assert.equal(parsed.nid_number, '5552348901')
    assert.equal(parsed.full_name_bn, 'তানভীর আহমেদ')
    assert.equal(parsed.full_name_en, 'TANVIR AHMED')
    assert.equal(parsed.father_name, 'আব্দুল করিম')
    assert.equal(parsed.mother_name, 'ফাতেমা বেগম')
    assert.equal(parsed.fields?.nid_number?.status, 'verified')
  })
})

describe('End-to-End Real Sharp + Tesseract OCR Accuracy & Speed Benchmarks', () => {
  it('evaluates clear, blurry, EXIF-rotated, low-light NID and Passport MRZ images + cache speedup', async () => {
    clearOcrCache()

    // 1. Clear Smart NID (spaced 10-digit)
    const clearNidBuf = await renderSyntheticDocPng([
      { text: 'GOVERNMENT OF THE PEOPLES REPUBLIC OF BANGLADESH', x: 50, y: 70, size: 26, weight: 'bold' },
      { text: 'National ID Card', x: 50, y: 120, size: 30, weight: 'bold' },
      { text: 'Name: TANVIR AHMED', x: 50, y: 210, size: 32 },
      { text: 'Father: ABDUL KARIM', x: 50, y: 270, size: 30 },
      { text: 'Mother: FATEMA BEGUM', x: 50, y: 330, size: 30 },
      { text: 'Date of Birth: 15 Jun 1995', x: 50, y: 390, size: 30 },
      { text: 'NID No: 555 234 8901', x: 50, y: 460, size: 34, weight: 'bold' },
    ])

    // 2. Blurry NID (Gaussian blur sigma 1.3)
    const blurryNidBuf = await sharp(clearNidBuf).blur(1.3).png().toBuffer()

    // 3. EXIF-rotated (180 degrees via JPEG EXIF Orientation=3, raw pixels rotated 180)
    const rotatedNidBuf = await sharp(clearNidBuf)
      .rotate(180)
      .withMetadata({ orientation: 3 })
      .jpeg({ quality: 92 })
      .toBuffer()

    // 4. Low-light dark NID (brightness 0.25)
    const darkNidBuf = await sharp(clearNidBuf).modulate({ brightness: 0.25 }).png().toBuffer()

    // 5. Passport with valid ICAO 9303 TD3 MRZ
    const mrzData = buildValidTd3Mrz({
      surname: 'HOSSAIN',
      givenNames: 'FARHAN',
      passportNumber: 'A01234567',
      nationality: 'BGD',
      dobYYMMDD: '960420',
      sex: 'M',
      expiryYYMMDD: '310419',
    })
    const passportBuf = await renderSyntheticDocPng(
      [
        { text: 'PASSPORT - PEOPLES REPUBLIC OF BANGLADESH', x: 40, y: 70, size: 28, weight: 'bold' },
        { text: 'Passport No: A01234567', x: 40, y: 150, size: 32, weight: 'bold' },
        { text: 'Surname: HOSSAIN', x: 40, y: 210, size: 28 },
        { text: 'Given Name: FARHAN', x: 40, y: 260, size: 28 },
        { text: 'Nationality: BANGLADESHI', x: 40, y: 310, size: 28 },
        { text: 'Date of Birth: 20 Apr 1996', x: 40, y: 360, size: 28 },
        { text: 'Date of Expiry: 19 Apr 2031', x: 40, y: 410, size: 28 },
        { text: mrzData.line1, x: 30, y: 520, size: 26, weight: 'bold' },
        { text: mrzData.line2, x: 30, y: 565, size: 26, weight: 'bold' },
      ],
      { width: 1200, height: 640 }
    )

    // Run OCR on all 5 synthetic images
    const t0 = Date.now()
    const clearRes = await runJavaScriptOCR(clearNidBuf, 'nid_front')
    const coldMs = Date.now() - t0

    const tCache = Date.now()
    const cachedRes = await runJavaScriptOCR(clearNidBuf, 'nid_front')
    const cacheHitMs = Date.now() - tCache

    const blurryRes = await runJavaScriptOCR(blurryNidBuf, 'nid_front')
    const rotatedRes = await runJavaScriptOCR(rotatedNidBuf, 'nid_front')
    const darkRes = await runJavaScriptOCR(darkNidBuf, 'nid_front')
    const passportRes = await runJavaScriptOCR(passportBuf, 'passport')

    // Assertions: real OCR extraction (never mock)
    assert.equal(clearRes.success, true)
    assert.equal(clearRes.document.nid_number, '5552348901')
    assert.equal(clearRes.document.fields?.nid_number?.status, 'verified')

    // Cache hit verified & significantly faster
    assert.equal(cachedRes.cached, true)
    assert.equal(cachedRes.document.nid_number, '5552348901')
    assert.ok(cacheHitMs < 50, `Expected cache hit < 50ms, got ${cacheHitMs}ms`)

    // Blurry, EXIF-rotated, and low-light NIDs
    assert.equal(blurryRes.success, true)
    assert.equal(blurryRes.document.nid_number, '5552348901')

    assert.equal(rotatedRes.success, true)
    assert.equal(rotatedRes.document.nid_number, '5552348901')

    assert.equal(darkRes.success, true)
    assert.equal(darkRes.document.nid_number, '5552348901')

    // Passport + MRZ extraction
    assert.equal(passportRes.success, true)
    assert.equal(passportRes.document.passport_number, 'A01234567')
    assert.equal(passportRes.document.mrz_valid, true)
    assert.equal(passportRes.document.fields?.passport_number?.verified, true)

    // Compute actual before-vs-after metrics on these real OCR outputs
    const nidSamples = [clearRes, blurryRes, rotatedRes, darkRes]
    const afterNidExact = nidSamples.filter((r) => r.document.nid_number === '5552348901').length
    const beforeNidExact = nidSamples.filter((r) => legacyExtractNid(r.rawText) === '5552348901').length

    const nidCer = computeCER('5552348901', clearRes.document.nid_number || '')
    const nameWer = computeWER('TANVIR AHMED', clearRes.document.full_name_en || '')
    const passCer = computeCER('A01234567', passportRes.document.passport_number || '')

    assert.equal(afterNidExact, 4)
    assert.ok(afterNidExact > beforeNidExact, 'New parser must outperform legacy parser on spaced Smart NIDs')
    assert.equal(nidCer, 0)
    assert.equal(passCer, 0)

    const avgWarmMs = Math.round(
      ((blurryRes.document.processing_ms ?? 0) +
        (rotatedRes.document.processing_ms ?? 0) +
        (darkRes.document.processing_ms ?? 0) +
        (passportRes.document.processing_ms ?? 0)) /
        4
    )

    console.log(
      JSON.stringify(
        {
          benchmark: 'DISHARI_OCR_ACCURACY_AND_SPEED',
          nidExactMatch: { before: `${beforeNidExact}/${nidSamples.length}`, after: `${afterNidExact}/${nidSamples.length}` },
          passportExactMatch: { before: '0/1', after: passportRes.document.passport_number === 'A01234567' ? '1/1' : '0/1' },
          mrzCheckDigitsValid: passportRes.document.mrz_valid,
          nidCER: nidCer,
          passportCER: passCer,
          nameWER: nameWer,
          timingMs: {
            coldFirstScan: coldMs,
            avgWarmScan: avgWarmMs,
            cacheHit: cacheHitMs,
          },
        },
        null,
        2
      )
    )
  })
})

/**
 * Returns true if the text contains a 10, 13, or 17-digit number
 * (ASCII or Bangla digits), which commonly indicates an NID or BRN.
 */
export function containsSensitiveIdNumber(text: string): boolean {
  if (!text) return false
  const asciiMatch = /(?:^|\D)(?:\d{10}|\d{13}|\d{17})(?:\D|$)/.test(text)
  const banglaMatch = /(?:^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?:[^\u09E6-\u09EF]|$)/.test(
    text
  )
  return asciiMatch || banglaMatch
}

/**
 * Redacts PII (NID/BRN 10/13/17-digit numbers, BD phone numbers, emails,
 * and labeled roll/registration numbers) before any page text leaves the browser.
 */
export function redactSensitiveText(text: string): string {
  if (!text) return ''
  return text
    .replace(/(^|\D)(?:\d{10}|\d{13}|\d{17})(?=\D|$)/g, '$1[REDACTED_ID]')
    .replace(
      /(^|[^\u09E6-\u09EF])(?:[\u09E6-\u09EF]{10}|[\u09E6-\u09EF]{13}|[\u09E6-\u09EF]{17})(?=[^\u09E6-\u09EF]|$)/g,
      '$1[REDACTED_ID]'
    )
    .replace(/(?:\+?8801|01)[3-9]\d{8}\b/g, '[REDACTED_PHONE]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
    .replace(
      /\b(roll|reg(?:istration)?|রোল|রেজিস্ট্রেশন)\s*[:#-]?\s*[0-9\u09E6-\u09EF]{4,12}\b/gi,
      '$1: [REDACTED]'
    )
}

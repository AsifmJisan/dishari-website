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

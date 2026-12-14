const BN_DIGITS = '০১২৩৪৫৬৭৮৯'

export function normalizeMatchText(str: string): string {
  if (!str) return ''
  return str
    .normalize('NFC')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)))
    .toLowerCase()
    .replace(/[\u0964.,!?;:'"()[\]{}/\\_\-=+*&^%$#@~`|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

export function formatNumber(n: number | string, lang: 'bn' | 'en' = 'bn'): string {
  const str = String(n)
  if (lang === 'en') return str
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d)
}

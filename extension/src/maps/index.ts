import birthRegMapRaw from './birth-registration.json'
import nidCorrectionMapRaw from './nid-correction.json'
import { FormFieldMapSchema, type FormFieldMap } from './schema'

const MAPS: Record<string, FormFieldMap> = {
  'birth-registration': FormFieldMapSchema.parse(birthRegMapRaw),
  'nid-correction': FormFieldMapSchema.parse(nidCorrectionMapRaw),
}

export function getMap(slug: string | null | undefined): FormFieldMap | null {
  if (!slug) return null
  return MAPS[slug] ?? null
}

export function hasMap(slug: string | null | undefined): boolean {
  return Boolean(slug && MAPS[slug])
}

export function getAllMapSlugs(): string[] {
  return Object.keys(MAPS)
}

export function inferServiceSlugFromUrl(url: string): string | null {
  const lower = url.toLowerCase()
  if (lower.includes('nidw.gov.bd') || lower.includes('/mock/nid')) {
    return 'nid-correction'
  }
  if (lower.includes('bdris.gov.bd') || lower.includes('/mock/bdris')) {
    return 'birth-registration'
  }
  return null
}

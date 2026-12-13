import { z } from 'zod'
import type { DbQueryable } from './auth/migration.js'

export interface DocsConfig {
  isPublic: boolean
  startDate: string
  endDate: string
  lastUpdated: string
}

export const docsConfigUpdateSchema = z
  .object({
    isPublic: z.boolean().optional(),
    startDate: z.string().datetime({ offset: true }).optional(),
    endDate: z.string().datetime({ offset: true }).optional(),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.startDate).getTime() <= new Date(data.endDate).getTime()
      }
      return true
    },
    { message: 'startDate must be before or equal to endDate' }
  )

const DEFAULT_DOCS_CONFIG: DocsConfig = {
  isPublic: true,
  startDate: '2026-06-10T00:00:00.000Z',
  endDate: '2030-12-31T23:59:59.000Z',
  lastUpdated: new Date().toISOString(),
}

export function isDocsAccessibleFromConfig(config: DocsConfig): boolean {
  if (!config.isPublic) return false
  const now = Date.now()
  const start = new Date(config.startDate).getTime()
  const end = new Date(config.endDate).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return false
  return now >= start && now <= end
}

export async function getDocsConfig(db: DbQueryable): Promise<DocsConfig> {
  const res = await db.query(
    'SELECT is_public, start_date, end_date, updated_at FROM docs_config WHERE id = 1'
  )
  if (res.rows.length === 0) {
    return { ...DEFAULT_DOCS_CONFIG }
  }
  const row = res.rows[0]
  return {
    isPublic: Boolean(row.is_public),
    startDate: new Date(row.start_date).toISOString(),
    endDate: new Date(row.end_date).toISOString(),
    lastUpdated: new Date(row.updated_at ?? Date.now()).toISOString(),
  }
}

export async function updateDocsConfig(
  db: DbQueryable,
  patch: Partial<Pick<DocsConfig, 'isPublic' | 'startDate' | 'endDate'>>
): Promise<DocsConfig> {
  const current = await getDocsConfig(db)
  const nextIsPublic = patch.isPublic !== undefined ? patch.isPublic : current.isPublic
  const nextStart = patch.startDate !== undefined ? patch.startDate : current.startDate
  const nextEnd = patch.endDate !== undefined ? patch.endDate : current.endDate

  const res = await db.query(
    `INSERT INTO docs_config (id, is_public, start_date, end_date, updated_at)
     VALUES (1, $1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (id) DO UPDATE
       SET is_public = EXCLUDED.is_public,
           start_date = EXCLUDED.start_date,
           end_date = EXCLUDED.end_date,
           updated_at = CURRENT_TIMESTAMP
     RETURNING is_public, start_date, end_date, updated_at`,
    [nextIsPublic, nextStart, nextEnd]
  )

  const row = res.rows[0]
  return {
    isPublic: Boolean(row.is_public),
    startDate: new Date(row.start_date).toISOString(),
    endDate: new Date(row.end_date).toISOString(),
    lastUpdated: new Date(row.updated_at ?? Date.now()).toISOString(),
  }
}

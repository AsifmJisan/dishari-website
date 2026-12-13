import type { DbQueryable } from '../auth/migration.js'

export interface AuditEventInput {
  actorUserId?: number | null
  actorRole?: string | null
  action: string
  resourceType: string
  resourceId?: string | number | null
  outcome: 'success' | 'denied' | 'error'
  ipAddress?: string | null
  requestId?: string | null
  metadata?: Record<string, string | number | boolean | null>
}

export async function recordAuditEvent(
  db: DbQueryable,
  event: AuditEventInput
): Promise<void> {
  try {
    await db.query(
      `INSERT INTO audit_logs (actor_user_id, actor_role, action, resource_type, resource_id, outcome, ip_address, request_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        event.actorUserId ?? null,
        event.actorRole ?? null,
        event.action,
        event.resourceType,
        event.resourceId !== undefined && event.resourceId !== null ? String(event.resourceId) : null,
        event.outcome,
        event.ipAddress ? event.ipAddress.slice(0, 64) : null,
        event.requestId ?? null,
        JSON.stringify(event.metadata ?? {}),
      ]
    )
  } catch {
    // Audit logging should not crash the primary request if audit table is unavailable in minimal mocks
  }
}

import type { CitizenDeadline } from '@/types'

export type DeadlineStatus = 'upcoming' | 'expired'

export function isDeadlineExpired(deadlineIso: string, now: Date = new Date()): boolean {
  const parsed = new Date(deadlineIso)
  if (Number.isNaN(parsed.getTime())) return false
  // Compare end of deadline day (local/UTC date string YYYY-MM-DD)
  const todayStr = now.toISOString().slice(0, 10)
  return deadlineIso.slice(0, 10) < todayStr
}

export function getDeadlineStatus(deadlineIso: string, now: Date = new Date()): DeadlineStatus {
  return isDeadlineExpired(deadlineIso, now) ? 'expired' : 'upcoming'
}

export function annotateDeadlines(
  deadlines: CitizenDeadline[],
  now: Date = new Date()
): Array<CitizenDeadline & { expired: boolean }> {
  return deadlines.map((d) => ({
    ...d,
    expired: isDeadlineExpired(d.deadline, now),
  }))
}

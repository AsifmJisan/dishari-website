import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { annotateDeadlines, getDeadlineStatus, isDeadlineExpired } from '../lib/deadlines'

describe('deadlines date computation', () => {
  it('marks 2026-11-30 as expired relative to 2026-12-10', () => {
    const refNow = new Date('2026-12-10T10:00:00Z')
    assert.equal(isDeadlineExpired('2026-11-30', refNow), true)
    assert.equal(getDeadlineStatus('2026-11-30', refNow), 'expired')
  })

  it('marks future deadlines as upcoming', () => {
    const refNow = new Date('2026-12-10T10:00:00Z')
    assert.equal(isDeadlineExpired('2026-12-15', refNow), false)
    assert.equal(getDeadlineStatus('2026-12-15', refNow), 'upcoming')
  })

  it('annotates a mixed list of deadlines accurately', () => {
    const refNow = new Date('2026-12-10T10:00:00Z')
    const annotated = annotateDeadlines(
      [
        {
          id: 'tax-2026',
          title_bn: 'আয়কর রিটার্ন',
          title_en: 'Income Tax Return',
          deadline: '2026-11-30',
          category: 'tax',
          urgency: 'high',
          description_bn: '...',
          description_en: '...',
          required_docs: [],
        },
        {
          id: 'pmet-2026',
          title_bn: 'উপবৃত্তি',
          title_en: 'Scholarship',
          deadline: '2026-12-15',
          category: 'education',
          urgency: 'medium',
          description_bn: '...',
          description_en: '...',
          required_docs: [],
        },
      ],
      refNow
    )

    assert.equal(annotated[0].expired, true)
    assert.equal(annotated[1].expired, false)
  })
})

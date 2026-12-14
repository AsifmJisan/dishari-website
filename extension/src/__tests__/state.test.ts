import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { selectPanelView } from '../sidepanel/state'
import type { RunState } from '../types/messages'

function makeState(overrides: Partial<RunState> = {}): RunState {
  return {
    status: 'idle',
    serviceSlug: 'birth-registration',
    taskId: 'task-1',
    currentStepIndex: 1,
    totalSteps: 4,
    stepLabelBn: 'ঠিকানা ও অফিস',
    checkpointMessageBn: null,
    trackingNumber: null,
    filledCount: 0,
    totalFieldCount: 20,
    fieldResults: {},
    timeline: [],
    ...overrides,
  }
}

describe('selectPanelView', () => {
  it('maps all RunStatus values to the expected PanelScreen', () => {
    assert.equal(selectPanelView(null).screen, 'idle')
    assert.equal(selectPanelView(makeState({ status: 'idle' })).screen, 'idle')
    assert.equal(selectPanelView(makeState({ status: 'starting' })).screen, 'running')
    assert.equal(selectPanelView(makeState({ status: 'filling' })).screen, 'running')
    assert.equal(selectPanelView(makeState({ status: 'waiting_captcha' })).screen, 'needs_you')
    assert.equal(selectPanelView(makeState({ status: 'waiting_otp' })).screen, 'needs_you')
    assert.equal(selectPanelView(makeState({ status: 'waiting_payment' })).screen, 'needs_you')
    assert.equal(selectPanelView(makeState({ status: 'needs_review' })).screen, 'review')
    assert.equal(selectPanelView(makeState({ status: 'completed', trackingNumber: 'BDRIS-1' })).screen, 'done')
    assert.equal(selectPanelView(makeState({ status: 'stopped' })).screen, 'stopped_error')
    assert.equal(selectPanelView(makeState({ status: 'error', errorKind: 'tab_closed' })).screen, 'stopped_error')
  })

  it('computes honest filled/unfilled counts and splits attentionFields from fieldResults', () => {
    const view = selectPanelView(
      makeState({
        status: 'needs_review',
        totalFieldCount: 3,
        fieldResults: {
          'office.division': { status: 'filled', labelBn: 'বিভাগ' },
          'child.dob': { status: 'failed', labelBn: 'জন্ম তারিখ', selector: '#childDob' },
          'child.nameBn': { status: 'filled', labelBn: 'শিশুর নাম' },
        },
      })
    )

    assert.equal(view.filledCount, 2)
    assert.equal(view.unfilledCount, 1)
    assert.equal(view.filledFields.length, 2)
    assert.equal(view.attentionFields.length, 1)
    assert.equal(view.attentionFields[0].key, 'child.dob')
  })

  it('returns specific Bangla error messages for errorKind and caps timeline at 50', () => {
    const expired = selectPanelView(makeState({ status: 'error', errorKind: 'session_expired' }))
    assert.match(expired.errorMessageBn, /সেশনের মেয়াদ শেষ/)

    const closed = selectPanelView(makeState({ status: 'error', errorKind: 'tab_closed' }))
    assert.match(closed.errorMessageBn, /ট্যাবটি বন্ধ/)

    const longTimeline = Array.from({ length: 65 }, (_, i) => ({
      id: String(i),
      timestamp: '12:00',
      event: 'INFO',
      messageBn: `m${i}`,
      messageEn: `m${i}`,
      level: 'info' as const,
    }))
    const capped = selectPanelView(makeState({ status: 'filling', timeline: longTimeline }))
    assert.equal(capped.timeline.length, 50)
    assert.equal(capped.timeline[0].id, '15')
  })
})

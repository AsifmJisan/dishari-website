import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { getMap, hasMap, inferServiceSlugFromUrl } from '../maps'
import { containsSensitiveIdNumber } from '../lib/redact'
import { selectPanelView } from '../sidepanel/state'
import type { RunState } from '../types/messages'

describe('multi-service map registry & waiting_login', () => {
  it('returns null for unknown service slugs and never falls back to birth-registration', () => {
    assert.equal(getMap('unknown-service'), null)
    assert.equal(hasMap('unknown-service'), false)
    assert.ok(getMap('birth-registration'))
    assert.ok(getMap('nid-correction'))
  })

  it('infers service slug from portal URLs without guessing unknown hosts', () => {
    assert.equal(inferServiceSlugFromUrl('https://services.nidw.gov.bd/nid-pub/'), 'nid-correction')
    assert.equal(inferServiceSlugFromUrl('http://localhost:3000/mock/nid/index.html'), 'nid-correction')
    assert.equal(inferServiceSlugFromUrl('https://bdris.gov.bd/br/application'), 'birth-registration')
    assert.equal(inferServiceSlugFromUrl('https://example.com'), null)
  })

  it('maps waiting_login to needs_you screen with EC login guidance', () => {
    const state: RunState = {
      status: 'waiting_login',
      serviceSlug: 'nid-correction',
      taskId: 'FILL-TEST',
      currentStepIndex: 1,
      totalSteps: 4,
      stepLabelBn: 'লগইন',
      checkpointMessageBn: null,
      trackingNumber: null,
      filledCount: 0,
      totalFieldCount: 7,
      fieldResults: {},
      timeline: [],
    }
    const vm = selectPanelView(state)
    assert.equal(vm.screen, 'needs_you')
    assert.equal(vm.needsYou?.kind, 'login')
    assert.ok(vm.needsYou?.messageBn.includes('নির্বাচন কমিশনের সাইটে লগইন করুন'))
  })

  it('refuses snapshots containing 10, 13, or 17-digit NID/BRN numbers', () => {
    assert.equal(containsSensitiveIdNumber('NID: 1234567890'), true)
    assert.equal(containsSensitiveIdNumber('OLD: 1990269123456'), true)
    assert.equal(containsSensitiveIdNumber('BRN: 20012691234567890'), true)
    assert.equal(containsSensitiveIdNumber('Fee: 230 BDT, Code: 12345'), false)
  })
})

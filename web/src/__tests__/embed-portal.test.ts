import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getEmbedPortalConfig,
  isValidSameOriginMessage,
  selectEmbeddedPanelView,
} from '../lib/embed-portal.js'

describe('embed-portal allowlist, origin checks & state machine', () => {
  it('only returns config for allowlisted service slugs', () => {
    const ok = getEmbedPortalConfig('birth-registration')
    assert.ok(ok)
    assert.equal(ok.portalHost, 'bdris.gov.bd')
    assert.equal(ok.liveUrl, 'https://bdris.gov.bd/br/application')

    assert.equal(getEmbedPortalConfig('https://evil.com'), null)
    assert.equal(getEmbedPortalConfig('unknown-service'), null)
  })

  it('rejects postMessage events from other origins or other windows/sources', () => {
    const selfWin = { name: 'self' }
    const otherWin = { name: 'iframe' }

    assert.equal(
      isValidSameOriginMessage({ origin: 'http://localhost:3000', source: selfWin as any }, 'http://localhost:3000', selfWin),
      true
    )
    assert.equal(
      isValidSameOriginMessage({ origin: 'https://evil.com', source: selfWin as any }, 'http://localhost:3000', selfWin),
      false
    )
    assert.equal(
      isValidSameOriginMessage({ origin: 'http://localhost:3000', source: otherWin as any }, 'http://localhost:3000', selfWin),
      false
    )
    assert.equal(
      isValidSameOriginMessage({ origin: '', source: selfWin as any }, '', selfWin),
      false
    )
  })

  it('maps EmbeddedRunState statuses to panel screens and calculates honest counts', () => {
    assert.equal(selectEmbeddedPanelView(null).screen, 'idle')
    assert.equal(
      selectEmbeddedPanelView({
        status: 'filling',
        currentStepIndex: 2,
        totalSteps: 4,
        stepLabelBn: 'শিশুর তথ্য',
        checkpointMessageBn: null,
        trackingNumber: null,
        filledCount: 10,
        totalFieldCount: 20,
      }).screen,
      'running'
    )

    const needsYou = selectEmbeddedPanelView({
      status: 'waiting_payment',
      currentStepIndex: 4,
      totalSteps: 4,
      stepLabelBn: 'পেমেন্ট',
      checkpointMessageBn: 'ফি পরিশোধ করুন',
      trackingNumber: null,
      filledCount: 18,
      totalFieldCount: 20,
    })
    assert.equal(needsYou.screen, 'needs_you')
    assert.equal(needsYou.needsYouKind, 'payment')
    assert.equal(needsYou.progressPercent, 90)
    assert.equal(needsYou.unfilledCount, 2)

    assert.equal(
      selectEmbeddedPanelView({
        status: 'needs_review',
        currentStepIndex: 4,
        totalSteps: 4,
        stepLabelBn: 'পর্যালোচনা',
        checkpointMessageBn: null,
        trackingNumber: null,
        filledCount: 20,
        totalFieldCount: 20,
      }).screen,
      'review'
    )
    assert.equal(
      selectEmbeddedPanelView({
        status: 'completed',
        currentStepIndex: 4,
        totalSteps: 4,
        stepLabelBn: 'সম্পন্ন',
        checkpointMessageBn: null,
        trackingNumber: 'BDRIS-2026-111222',
        filledCount: 20,
        totalFieldCount: 20,
      }).screen,
      'done'
    )
    assert.equal(
      selectEmbeddedPanelView({
        status: 'error',
        currentStepIndex: 2,
        totalSteps: 4,
        stepLabelBn: 'ত্রুটি',
        checkpointMessageBn: null,
        trackingNumber: null,
        filledCount: 5,
        totalFieldCount: 20,
      }).screen,
      'stopped_error'
    )
  })
})

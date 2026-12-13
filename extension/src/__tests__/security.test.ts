import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  isAllowedPortalOrigin,
  isAllowedWebOrigin,
  validateApiBaseUrl,
  validateFileDownloadUrl,
  validateSenderForMessage,
  validateStartFillPayload,
} from '../lib/security'
import { getServiceMap } from '../maps/registry'

describe('Extension origin, sender, message, and map security', () => {
  const validPlan = {
    values: { 'child.nameBn': 'পরীক্ষা' },
    files: [
      {
        key: 'documents.hospital_certificate',
        url: 'http://localhost:5000/api/fill-files/signed-token-123',
        fileName: 'cert.png',
        mimeType: 'image/png',
      },
    ],
  }

  it('enforces exact origin allowlists for web, API, and portal URLs', () => {
    assert.equal(isAllowedWebOrigin('http://localhost:3000/services/birth-registration'), true)
    assert.equal(isAllowedWebOrigin('https://evil.example.com/phish'), false)
    assert.equal(isAllowedPortalOrigin('birth-registration', 'https://bdris.gov.bd/apply'), true)
    assert.equal(isAllowedPortalOrigin('birth-registration', 'https://bdris.gov.bd.evil.com/'), false)

    assert.equal(validateApiBaseUrl('http://localhost:5000/api'), 'http://localhost:5000/api')
    assert.equal(validateApiBaseUrl('https://attacker.example/steal'), null)
    assert.equal(validateFileDownloadUrl('http://localhost:5000/api/fill-files/abc'), 'http://localhost:5000/api/fill-files/abc')
    assert.equal(validateFileDownloadUrl('https://bdris.gov.bd/private/secret'), null)
    assert.equal(validateFileDownloadUrl('javascript:alert(1)'), null)
  })

  it('validates START_FILL payloads and rejects missing plans or injected apiBaseUrl', () => {
    const valid = validateStartFillPayload({
      serviceSlug: 'birth-registration',
      taskId: 'FILL-1234',
      fillToken: '0123456789abcdef0123456789abcdef',
      apiBaseUrl: 'http://localhost:5000/api',
      plan: validPlan,
    })
    assert.equal(valid.ok, true)

    // Missing plan must fail closed (never fall back to demo PII)
    const missingPlan = validateStartFillPayload({
      serviceSlug: 'birth-registration',
      taskId: 'FILL-1234',
      fillToken: '0123456789abcdef0123456789abcdef',
    })
    assert.equal(missingPlan.ok, false)

    // Injected attacker apiBaseUrl must fail closed
    const evilApi = validateStartFillPayload({
      serviceSlug: 'birth-registration',
      taskId: 'FILL-1234',
      fillToken: '0123456789abcdef0123456789abcdef',
      apiBaseUrl: 'https://evil.example/api',
      plan: validPlan,
    })
    assert.equal(evilApi.ok, false)

    // Fuzzing malformed inputs
    for (const bad of [null, undefined, 'str', 123, [], { serviceSlug: '../etc' }]) {
      assert.equal(validateStartFillPayload(bad).ok, false)
    }
  })

  it('enforces strict sender authorization per message type', () => {
    const ctx = {
      runtimeId: 'ext-id-123',
      extensionBaseUrl: 'chrome-extension://ext-id-123/',
      targetTabId: 42,
      activeServiceSlug: 'birth-registration',
    }

    // Wrong extension ID rejected
    assert.equal(
      validateSenderForMessage('GET_STATE', { id: 'other-ext', url: 'chrome-extension://other-ext/sidepanel.html' }, ctx)
        .allowed,
      false
    )

    // Content script cannot call STOP_RUN or DUMP_ACTIVE_TAB_FIELDS
    assert.equal(
      validateSenderForMessage('STOP_RUN', { id: 'ext-id-123', tab: { id: 42 }, url: 'https://bdris.gov.bd/' }, ctx)
        .allowed,
      false
    )
    assert.equal(
      validateSenderForMessage(
        'DUMP_ACTIVE_TAB_FIELDS',
        { id: 'ext-id-123', tab: { id: 42 }, url: 'https://bdris.gov.bd/' },
        ctx
      ).allowed,
      false
    )

    // Only allowlisted web origin tab can send START_FILL
    assert.equal(
      validateSenderForMessage(
        'START_FILL',
        { id: 'ext-id-123', tab: { id: 10 }, url: 'http://localhost:3000/services/birth-registration' },
        ctx
      ).allowed,
      true
    )
    assert.equal(
      validateSenderForMessage(
        'START_FILL',
        { id: 'ext-id-123', tab: { id: 10 }, url: 'https://evil.example/' },
        ctx
      ).allowed,
      false
    )

    // GET_ACTIVE_PLAN requires exact targetTabId AND allowed portal origin
    assert.equal(
      validateSenderForMessage(
        'GET_ACTIVE_PLAN',
        { id: 'ext-id-123', tab: { id: 42 }, url: 'https://bdris.gov.bd/application' },
        ctx
      ).allowed,
      true
    )
    assert.equal(
      validateSenderForMessage(
        'GET_ACTIVE_PLAN',
        { id: 'ext-id-123', tab: { id: 99 }, url: 'https://bdris.gov.bd/application' },
        ctx
      ).allowed,
      false
    )
    assert.equal(
      validateSenderForMessage(
        'GET_ACTIVE_PLAN',
        { id: 'ext-id-123', tab: { id: 42 }, url: 'https://evil.example/' },
        ctx
      ).allowed,
      false
    )
  })

  it('fails closed for unmapped service slugs instead of reusing birth-registration map', () => {
    assert.ok(getServiceMap('birth-registration'))
    assert.equal(getServiceMap('passport'), null)
    assert.equal(getServiceMap('nid-correction'), null)
    assert.equal(getServiceMap('__proto__'), null)
  })
})

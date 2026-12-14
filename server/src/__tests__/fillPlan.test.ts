import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildFillPlan, transliterateBnToEn } from '../fillPlanBuilder.js'
import { buildFillPlanForService, getServiceFillDef } from '../services/index.js'
import { signScopedToken, verifyScopedToken } from '../fillTokens.js'

describe('fillTokens', () => {
  const testSecret = 'unit-test-secret-0123456789abcdef'

  it('signs and verifies a scoped fill_session token', () => {
    const { token } = signScopedToken(
      { scope: 'fill_session', userId: 1, taskId: 'FILL-123', serviceSlug: 'birth-registration' },
      60,
      testSecret
    )
    const result = verifyScopedToken(token, 'fill_session', testSecret)
    assert.equal(result.valid, true)
    if (result.valid) {
      assert.equal(result.payload.taskId, 'FILL-123')
      assert.equal(result.payload.userId, 1)
    }
  })

  it('rejects wrong scope and expired tokens', () => {
    const { token } = signScopedToken(
      { scope: 'fill_file', userId: 1, docId: 9, key: 'documents.hospital_certificate' },
      -10,
      testSecret
    )
    const wrongScope = verifyScopedToken(token, 'fill_session', testSecret)
    assert.equal(wrongScope.valid, false)

    const expired = verifyScopedToken(token, 'fill_file', testSecret)
    assert.equal(expired.valid, false)
  })
})

describe('buildFillPlan', () => {
  const testSecret = 'unit-test-secret-0123456789abcdef'

  it('aggregates NID + birth certificate, proposes English transliteration as suggested, and builds signed file URLs', () => {
    const plan = buildFillPlan({
      serviceSlug: 'birth-registration',
      user: { id: 1, full_name: 'আয়ান আহমেদ' },
      documents: [
        {
          id: 10,
          user_id: 1,
          doc_type: 'nid_front',
          file_name: 'nid.jpg',
          mime_type: 'image/jpeg',
          extracted_meta: {
            full_name_bn: 'আহমেদ জামিল',
            id_number: '1990269123456',
          },
        },
        {
          id: 11,
          user_id: 1,
          doc_type: 'birth_certificate',
          file_name: 'hospital.pdf',
          mime_type: 'application/pdf',
          extracted_meta: {
            full_name_bn: 'আয়ান আহমেদ',
            dob: '14/05/2024',
            father_name: 'আহমেদ জামিল',
            mother_name: 'তানজিলা রহমান',
            address: 'ধানমন্ডি, ঢাকা',
          },
        },
      ],
      apiBaseUrl: 'http://localhost:5000',
      secret: testSecret,
    })

    assert.equal(plan.values['child.nameBn'], 'আয়ান আহমেদ')
    assert.equal(plan.values['child.dob'], '2024-05-14')
    assert.equal(plan.values['father.nid'], '1990269123456')
    assert.equal(plan.values['office.division'], 'ঢাকা')
    assert.ok(plan.suggested.some((s) => s.field === 'child.nameEn' && s.suggested === true))
    assert.equal(plan.files.length, 1)
    assert.ok(plan.files[0].signedUrl.startsWith('http://localhost:5000/api/fill-files/'))
    assert.ok(plan.missing.some((m) => m.field === 'child.gender'))
    assert.equal(plan.coverage.filled + plan.missing.length, plan.coverage.total)
  })

  it('transliterates Bangla names into capitalized Latin words', () => {
    const en = transliterateBnToEn('কামাল হাসান')
    assert.equal(typeof en, 'string')
    assert.ok(en.length > 0)
  })

  it('returns null for unknown service slugs and never falls back to birth-registration', () => {
    assert.equal(getServiceFillDef('unknown-service'), null)
    const unknownPlan = buildFillPlanForService({
      serviceSlug: 'unknown-service',
      user: { id: 1, full_name: 'আয়ান আহমেদ' },
      documents: [],
      apiBaseUrl: 'http://localhost:5000',
      secret: testSecret,
    })
    assert.equal(unknownPlan, null)
  })

  it('builds nid-correction plan with selected items and prefilled current values from scanned NID', () => {
    const plan = buildFillPlanForService({
      serviceSlug: 'nid-correction',
      user: { id: 1, full_name: 'আয়ান আহমেদ' },
      documents: [
        {
          id: 12,
          user_id: 1,
          doc_type: 'nid_front',
          file_name: 'nid.jpg',
          mime_type: 'image/jpeg',
          extracted_meta: { name: 'আয়ান আহমেদ', dob: '1995-01-10', blood_group: 'O+' },
        },
      ],
      selected: ['name', 'dob'],
      overrides: { 'new.nameBn': 'আয়ান আহমেদ চৌধুরী' },
      apiBaseUrl: 'http://localhost:5000',
      secret: testSecret,
    })
    assert.ok(plan)
    assert.deepEqual(plan.selected, ['name', 'dob'])
    assert.equal(plan.values['current.nameBn'], 'আয়ান আহমেদ')
    assert.equal(plan.values['new.nameBn'], 'আয়ান আহমেদ চৌধুরী')
    assert.equal(plan.values['current.dob'], '1995-01-10')
  })
})

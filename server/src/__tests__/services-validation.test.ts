import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { officialServicesData } from '../seed.js'

describe('Service directory data integrity', () => {
  it('contains at least 30 unique services with HTTPS URLs, bilingual titles, fees, docs, and steps', () => {
    assert.ok(officialServicesData.length >= 30, `Expected >= 30 services, found ${officialServicesData.length}`)

    const slugs = new Set<string>()
    for (const svc of officialServicesData) {
      assert.ok(svc.slug && /^[a-z0-9-]+$/.test(svc.slug), `Invalid slug: ${svc.slug}`)
      assert.equal(slugs.has(svc.slug), false, `Duplicate slug: ${svc.slug}`)
      slugs.add(svc.slug)

      assert.ok(svc.name_bn && svc.name_bn.trim().length > 0, `Missing name_bn for ${svc.slug}`)
      assert.ok(svc.name_en && svc.name_en.trim().length > 0, `Missing name_en for ${svc.slug}`)
      assert.ok(svc.department_bn && svc.department_en, `Missing department for ${svc.slug}`)
      assert.ok(svc.fee && svc.fee.trim().length > 0, `Missing fee for ${svc.slug}`)
      assert.ok(Array.isArray(svc.required_docs) && svc.required_docs.length > 0, `Missing docs for ${svc.slug}`)
      assert.ok(Array.isArray(svc.steps) && svc.steps.length > 0, `Missing steps for ${svc.slug}`)

      if (svc.official_url) {
        assert.ok(
          svc.official_url.startsWith('https://'),
          `Insecure non-HTTPS official_url for ${svc.slug}: ${svc.official_url}`
        )
      }

      const serialized = JSON.stringify(svc)
      assert.equal(serialized.includes('TODO'), false, `Service ${svc.slug} contains literal TODO`)
    }
  })
})

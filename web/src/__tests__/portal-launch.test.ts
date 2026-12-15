import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resolveAllowlistedPortalUrl } from '../lib/embed-portal.js'
import { ALL_OFFICIAL_SERVICES } from '../lib/default-services.js'

describe('Web one-click launch allowlist & pinned marksheet service', () => {
  it('resolves only allowlisted official portal URLs keyed by slug', () => {
    assert.equal(resolveAllowlistedPortalUrl('ssc-hsc-marksheet'), 'https://www.educationboardresults.gov.bd/')
    assert.equal(resolveAllowlistedPortalUrl('birth-registration'), 'https://bdris.gov.bd/br/application')
    assert.equal(resolveAllowlistedPortalUrl('nid-correction'), 'https://services.nidw.gov.bd/')
    assert.equal(resolveAllowlistedPortalUrl('https://evil.example.com'), null)
    assert.equal(resolveAllowlistedPortalUrl('unknown-slug'), null)
  })

  it('pins ssc-hsc-marksheet first in ALL_OFFICIAL_SERVICES', () => {
    assert.equal(ALL_OFFICIAL_SERVICES[0]?.slug, 'ssc-hsc-marksheet')
  })
})

import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { JSDOM } from 'jsdom'
import birthRegMapRaw from '../maps/birth-registration.json'
import { fillField } from '../lib/fieldFill'

describe('live BDRIS step1 fixture', () => {
  it('matches live step 1 detection selector and fills controls using real .click() and normalized select', async () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'test/fixtures/live/bdris-step1.html'), 'utf8')
    const dom = new JSDOM(html)
    ;(globalThis as any).window = dom.window
    ;(globalThis as any).document = dom.window.document
    ;(globalThis as any).HTMLElement = dom.window.HTMLElement
    ;(globalThis as any).HTMLInputElement = dom.window.HTMLInputElement
    ;(globalThis as any).HTMLSelectElement = dom.window.HTMLSelectElement
    ;(globalThis as any).HTMLTextAreaElement = dom.window.HTMLTextAreaElement
    ;(globalThis as any).Event = dom.window.Event

    const step1 = birthRegMapRaw.steps[0]
    assert.ok(document.querySelector(step1.detect.liveSelector), 'Step 1 liveSelector must match fixture')
    assert.ok(document.querySelector(step1.next.liveSelector), 'Step 1 next.liveSelector must match fixture')

    const radioRes = await fillField(
      { from: 'office.type', selector: 'input[name="officeAddressType"]', type: 'radio' },
      'স্থায়ী ঠিকানা',
      {},
      'live'
    )
    assert.equal(radioRes.ok, true)
    assert.equal((document.getElementById('officePermanent') as HTMLInputElement).checked, true)

    const selectRes = await fillField(
      { from: 'office.country', selector: '#officeAddrCountry', type: 'select' },
      'japan',
      {},
      'live'
    )
    assert.equal(selectRes.ok, true)
    assert.equal((document.getElementById('officeAddrCountry') as HTMLSelectElement).value, '5881')
  })
})

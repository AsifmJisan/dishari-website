import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { buildPageSnapshot, resolveSnapshotRefElement } from '../content/snapshot'

describe('Page snapshot builder & highlight ref safety', () => {
  it('strips all field values, redacts PII, and excludes password/OTP/payment/CAPTCHA fields', () => {
    const dom = new JSDOM(`
      <!doctype html>
      <html>
        <head><title>Birth Reg 1990269123456</title></head>
        <body>
          <h1>Application Form - Call 01712345678</h1>
          <form>
            <label for="full_name">Applicant Name</label>
            <input id="full_name" name="full_name" type="text" value="Secret Citizen Name" required />

            <label for="nid">NID Number</label>
            <input id="nid" name="nid" type="text" value="1990269123456" />

            <label for="pw">Password</label>
            <input id="pw" name="password" type="password" value="my-secret-pw" />

            <label for="otp">OTP Code</label>
            <input id="otp" name="otp_code" type="text" value="123456" />

            <label for="card">Card CVV</label>
            <input id="card" name="card_cvv" type="text" value="999" />

            <label for="cap">Captcha</label>
            <input id="cap" name="captcha" type="text" value="42" />

            <div class="info">Contact user@example.com or 19902691234567890 for help</div>
            <button type="button">Next Step</button>
          </form>
        </body>
      </html>
    `)

    const refMap = new Map<string, Element>()
    const snapshot = buildPageSnapshot(dom.window.document, 'https://bdris.gov.bd/br/application?token=secret', refMap)
    const serialized = JSON.stringify(snapshot)

    // Field values must NEVER appear
    assert.equal(serialized.includes('Secret Citizen Name'), false)
    assert.equal(serialized.includes('my-secret-pw'), false)
    assert.equal(serialized.includes('1990269123456'), false)
    assert.equal(serialized.includes('01712345678'), false)
    assert.equal(serialized.includes('user@example.com'), false)
    assert.equal(serialized.includes('token=secret'), false)

    // Sensitive fields must be excluded completely
    const labels = snapshot.fields.map((f) => f.label.toLowerCase())
    assert.equal(labels.some((l) => l.includes('password')), false)
    assert.equal(labels.some((l) => l.includes('otp')), false)
    assert.equal(labels.some((l) => l.includes('cvv')), false)
    assert.equal(labels.some((l) => l.includes('captcha')), false)

    // Non-sensitive fields should have filled: true and stable refs
    assert.equal(snapshot.fields.length, 2)
    assert.equal(snapshot.fields[0].ref, 'e1')
    assert.equal(snapshot.fields[0].filled, true)
    assert.equal(snapshot.buttons[0].text, 'Next Step')
  })

  it('caps snapshot size at ~6 KB even on large pages', () => {
    const inputs = Array.from({ length: 120 }, (_, i) => `<label for="f${i}">Very Long Field Label Number ${i} For Testing Cap</label><input id="f${i}" type="text" />`).join('')
    const links = Array.from({ length: 50 }, (_, i) => `<a href="/p${i}">Navigation Link Item Number ${i}</a>`).join('')
    const dom = new JSDOM(`<html><body>${inputs}${links}</body></html>`)
    const snapshot = buildPageSnapshot(dom.window.document, 'https://bdris.gov.bd/')
    assert.ok(JSON.stringify(snapshot).length <= 6000, 'Snapshot must be capped at <= 6000 bytes')
  })

  it('rejects unknown or CSS-selector refs in resolveSnapshotRefElement', () => {
    const dom = new JSDOM(`<html><body><input id="a" type="text" /></body></html>`)
    const refMap = new Map<string, Element>()
    const snapshot = buildPageSnapshot(dom.window.document, 'https://bdris.gov.bd/', refMap)
    const validRef = snapshot.fields[0].ref

    assert.ok(resolveSnapshotRefElement(validRef, refMap))
    assert.equal(resolveSnapshotRefElement('e999', refMap), null)
    assert.equal(resolveSnapshotRefElement('#a', refMap), null)
    assert.equal(resolveSnapshotRefElement('input[name="a"]', refMap), null)
  })
})

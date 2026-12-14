import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { normalizeMatchText } from '../lib/normalize'
import { fillField, resolveSelectValue } from '../lib/fieldFill'

describe('normalizeMatchText & option matching', () => {
  beforeEach(() => {
    const dom = new JSDOM(`
      <!doctype html>
      <html><body>
        <select id="office">
          <option value="">নির্বাচন করুন</option>
          <option value="1">ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-১)</option>
          <option value="2">ঢাকা দক্ষিণ সিটি কর্পোরেশন (অঞ্চল-২)</option>
          <option value="3">রাজশাহী সিটি কর্পোরেশন</option>
        </select>
        <input id="dob" type="date" readonly />
        <input id="cert" type="file" accept=".png,.jpg" data-max-bytes="10" />
      </body></html>
    `)
    ;(globalThis as any).window = dom.window
    ;(globalThis as any).document = dom.window.document
    ;(globalThis as any).HTMLElement = dom.window.HTMLElement
    ;(globalThis as any).HTMLInputElement = dom.window.HTMLInputElement
    ;(globalThis as any).HTMLSelectElement = dom.window.HTMLSelectElement
    ;(globalThis as any).HTMLTextAreaElement = dom.window.HTMLTextAreaElement
    ;(globalThis as any).Event = dom.window.Event
  })

  it('normalizes decomposed Bangla forms, ZWJ/ZWNJ, and Bangla digits', () => {
    const decomposed = 'আ\u09AF\u09BC\u09BEন\u200C ১২৩!'
    const composed = 'আয়ান 123'
    assert.equal(normalizeMatchText(decomposed), normalizeMatchText(composed))
  })

  it('returns ambiguous with candidates instead of guessing first-of-many', () => {
    const sel = document.getElementById('office') as HTMLSelectElement
    const res = resolveSelectValue(sel, 'ঢাকা দক্ষিণ সিটি কর্পোরেশন', undefined, 'live')
    assert.equal(res.status, 'ambiguous')
    if (res.status === 'ambiguous') {
      assert.equal(res.candidates.length, 2)
    }

    const unique = resolveSelectValue(sel, 'রাজশাহী', undefined, 'live')
    assert.deepEqual(unique, { status: 'matched', value: '3' })
  })

  it('rejects readonly date inputs with not_filled_after_set', async () => {
    const res = await fillField(
      { from: 'child.dob', selector: '#dob', type: 'date' },
      '2024-05-14'
    )
    assert.equal(res.ok, false)
    assert.equal(res.status, 'error')
    assert.equal(res.reasonCode, 'not_filled_after_set')
  })

  it('rejects disallowed file extensions before setting DataTransfer', async () => {
    const res = await fillField(
      { from: 'documents.hospital_certificate', selector: '#cert', type: 'file' },
      undefined,
      {
        'documents.hospital_certificate': {
          key: 'documents.hospital_certificate',
          url: 'data:text/plain;base64,SGVsbG8=',
          fileName: 'doc.txt',
          mimeType: 'text/plain',
        },
      },
      'live',
      {
        fetchFileBytes: async () => ({
          ok: true,
          bytes: new Uint8Array([72, 101, 108, 108, 111]),
          mimeType: 'text/plain',
        }),
      }
    )
    assert.equal(res.ok, false)
    assert.equal(res.status, 'error')
    assert.equal(res.reasonCode, 'file_rejected')
  })
})

import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { fillField, formatDateValue, isTodoSelector } from '../lib/fieldFill'
import { buildSummaryText, narrateEvent } from '../lib/narration'
import birthRegMapRaw from '../maps/birth-registration.json'
import { FormFieldMapSchema } from '../maps/schema'

function setupDom(html: string) {
  const dom = new JSDOM(html, { url: 'http://localhost:3000/mock/bdris/index.html' })
  globalThis.window = dom.window as unknown as Window & typeof globalThis
  globalThis.document = dom.window.document
  globalThis.HTMLElement = dom.window.HTMLElement
  globalThis.HTMLInputElement = dom.window.HTMLInputElement
  globalThis.HTMLTextAreaElement = dom.window.HTMLTextAreaElement
  globalThis.HTMLSelectElement = dom.window.HTMLSelectElement
  globalThis.Event = dom.window.Event
  return dom
}

describe('birth-registration field map', () => {
  it('validates against FormFieldMapSchema', () => {
    const parsed = FormFieldMapSchema.parse(birthRegMapRaw)
    assert.equal(parsed.service, 'birth-registration')
    assert.equal(parsed.steps.length, 4)
    assert.ok(parsed.checkpoints.some((c) => c.type === 'captcha'))
    assert.ok(parsed.checkpoints.some((c) => c.type === 'review_submit'))
  })
})

describe('formatDateValue & isTodoSelector', () => {
  it('converts between YYYY-MM-DD and DD/MM/YYYY formats', () => {
    assert.equal(formatDateValue('14/05/2024', 'YYYY-MM-DD'), '2024-05-14')
    assert.equal(formatDateValue('2024-05-14', 'DD/MM/YYYY'), '14/05/2024')
    assert.equal(formatDateValue('2024-05-14', 'DD-MM-YYYY'), '14-05-2024')
  })

  it('detects TODO selectors', () => {
    assert.equal(isTodoSelector('TODO_SELECTOR'), true)
    assert.equal(isTodoSelector('TODO'), true)
    assert.equal(isTodoSelector('#childNameBn'), false)
  })
})

describe('fillField', () => {
  beforeEach(() => {
    setupDom(`
      <form>
        <input type="text" id="childNameBn" />
        <input type="date" id="childDob" />
        <select id="division">
          <option value="">Select</option>
          <option value="1">ঢাকা</option>
          <option value="2">চট্টগ্রাম</option>
        </select>
        <input type="radio" name="gender" value="M" />
        <input type="radio" name="gender" value="F" />
        <input type="checkbox" id="agree" />
      </form>
    `)
  })

  it('fills text input and dispatches input + change events', async () => {
    let inputFired = false
    let changeFired = false
    const el = document.getElementById('childNameBn') as HTMLInputElement
    el.addEventListener('input', () => { inputFired = true })
    el.addEventListener('change', () => { changeFired = true })

    const res = await fillField(
      { from: 'child.nameBn', selector: '#childNameBn', type: 'text' },
      'আয়ান আহমেদ'
    )
    assert.equal(res.ok, true)
    assert.equal(el.value, 'আয়ান আহমেদ')
    assert.equal(inputFired, true)
    assert.equal(changeFired, true)
  })

  it('fills select via valueMap and label fallback', async () => {
    const sel = document.getElementById('division') as HTMLSelectElement
    const res1 = await fillField(
      { from: 'office.division', selector: '#division', type: 'select', valueMap: { Dhaka: '1' } },
      'Dhaka'
    )
    assert.equal(res1.ok, true)
    assert.equal(sel.value, '1')

    const res2 = await fillField(
      { from: 'office.division', selector: '#division', type: 'select' },
      'চট্টগ্রাম'
    )
    assert.equal(res2.ok, true)
    assert.equal(sel.value, '2')
  })

  it('fills date, radio, and checkbox', async () => {
    const dobRes = await fillField(
      { from: 'child.dob', selector: '#childDob', type: 'date', format: 'YYYY-MM-DD' },
      '14/05/2024'
    )
    assert.equal(dobRes.ok, true)
    assert.equal((document.getElementById('childDob') as HTMLInputElement).value, '2024-05-14')

    const radioRes = await fillField(
      { from: 'child.gender', selector: 'input[name="gender"]', type: 'radio', valueMap: { পুরুষ: 'M' } },
      'পুরুষ'
    )
    assert.equal(radioRes.ok, true)
    assert.equal((document.querySelector('input[name="gender"][value="M"]') as HTMLInputElement).checked, true)

    const cbRes = await fillField(
      { from: 'agree', selector: '#agree', type: 'checkbox' },
      'true'
    )
    assert.equal(cbRes.ok, true)
    assert.equal((document.getElementById('agree') as HTMLInputElement).checked, true)
  })

  it('refuses TODO_SELECTOR in live mode and skips missing values', async () => {
    const unmapped = await fillField(
      { from: 'child.nameBn', selector: 'TODO_SELECTOR', type: 'text' },
      'আয়ান',
      {},
      'live'
    )
    assert.equal(unmapped.ok, false)
    assert.equal(unmapped.status, 'skipped_unmapped')

    const missing = await fillField(
      { from: 'child.nameBn', selector: '#childNameBn', type: 'text' },
      ''
    )
    assert.equal(missing.ok, false)
    assert.equal(missing.status, 'skipped_missing')
  })
})

describe('narration', () => {
  it('formats honest Bangla counts and checkpoint messages', () => {
    const sum = buildSummaryText(14, 16)
    assert.ok(sum.bn.includes('১৬টির মধ্যে ১৪টি'))
    assert.ok(sum.bn.includes('২টি'))

    const captcha = narrateEvent({ type: 'CHECKPOINT_CAPTCHA' })
    assert.ok(captcha.messageBn.includes('ক্যাপচা'))

    const done = narrateEvent({ type: 'DONE_TRACKING', trackingNumber: 'BDRIS-2026-123456' })
    assert.ok(done.messageBn.includes('BDRIS-2026-123456'))
  })
})

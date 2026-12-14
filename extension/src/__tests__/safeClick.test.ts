import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { safeClick } from '../lib/safeClick'

function walkSourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue
      out.push(...walkSourceFiles(full))
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full)
    }
  }
  return out
}

describe('safeClick hard safety rule', () => {
  it('greps extension/src and fails if .click(), requestSubmit, .submit(), or synthetic Enter appear outside safeClick.ts', () => {
    const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
    const safeClickPath = path.resolve(srcRoot, 'lib', 'safeClick.ts')
    const files = walkSourceFiles(srcRoot)
    const forbidden = /\.click\s*\(|requestSubmit\s*\(|\.submit\s*\(|key:\s*['"]Enter['"]/
    const violations: string[] = []

    for (const file of files) {
      if (path.resolve(file) === safeClickPath) continue
      const content = fs.readFileSync(file, 'utf8')
      if (forbidden.test(content)) {
        violations.push(path.relative(srcRoot, file))
      }
    }
    assert.deepEqual(violations, [], `Unsafe click/submit/Enter found in: ${violations.join(', ')}`)
  })

  it('refuses submit, confirm, pay, verify, OTP, neverClick, and final-step elements', () => {
    const dom = new JSDOM(`
      <button id="btnSubmit">আবেদন জমা দিন</button>
      <button id="btnPay">ফি পরিশোধ করুন</button>
      <button id="btnConfirm">Confirm</button>
      <button id="btnVerify">OTP Verify</button>
      <button id="btnNext" type="button">পরবর্তী</button>
      <button id="btnFinalNext" type="submit">Next</button>
      <input id="chk1" type="checkbox" />
    `)
    const doc = dom.window.document
    globalThis.HTMLElement = dom.window.HTMLElement as unknown as typeof HTMLElement

    assert.equal(safeClick(doc.getElementById('btnSubmit'), 'next', { isMarkedNext: true, stepRequiredComplete: true }).ok, false)
    assert.equal(safeClick(doc.getElementById('btnPay'), 'menu').ok, false)
    assert.equal(safeClick(doc.getElementById('btnConfirm'), 'next', { isMarkedNext: true, stepRequiredComplete: true }).ok, false)
    assert.equal(safeClick(doc.getElementById('btnVerify'), 'menu').ok, false)
    assert.equal(safeClick(doc.getElementById('btnNext'), 'next', { isMarkedNext: true, stepRequiredComplete: true, neverClickSelectors: ['#btnNext'] }).ok, false)
    assert.equal(safeClick(doc.getElementById('btnFinalNext'), 'next', { isMarkedNext: true, stepRequiredComplete: true, stepIsFinal: true }).ok, false)

    // Allowed tick & valid next
    assert.equal(safeClick(doc.getElementById('chk1'), 'tick').ok, true)
    assert.equal(safeClick(doc.getElementById('btnNext'), 'next', { isMarkedNext: true, stepRequiredComplete: true }).ok, true)
    // Next disallowed when required fields incomplete
    assert.equal(safeClick(doc.getElementById('btnNext'), 'next', { isMarkedNext: true, stepRequiredComplete: false }).ok, false)
  })
})

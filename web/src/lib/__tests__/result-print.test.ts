import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildResultSheetHtml } from '../result-print'

describe('Result sheet Print and PDF HTML layout (Tests 7 & 8)', () => {
  const officialResult = {
    studentName: 'তানভীর আহমেদ (TANVIR AHMED)',
    roll: '145892',
    registration: '1510928374',
    fatherName: 'মোঃ রহমান',
    motherName: 'ফাতেমা বেগম',
    group: 'Science',
    institutionName: 'Dhaka College',
    gpa: 5.0,
    grade: 'A+',
    resultStatus: 'passed' as const,
    subjects: [{ code: '101', name: 'Bangla I', grade: 'A+', gpa: 5.0 }],
    board: 'Dhaka',
    examYear: '2024',
    examType: 'HSC',
  }

  it('Test 7: generates A4 print layout preserving Bengali/English official data and hiding non-print UI', () => {
    const html = buildResultSheetHtml(officialResult, { isBn: true, mode: 'print' })
    assert.ok(html.includes('@page'))
    assert.ok(html.includes('size: A4'))
    assert.ok(html.includes('@media print'))
    assert.ok(html.includes('.no-print { display: none !important; }'))
    assert.ok(html.includes('তানভীর আহমেদ (TANVIR AHMED)'))
    assert.ok(html.includes('145892'))
    assert.ok(html.includes('1510928374'))
    assert.ok(html.includes('Dhaka College'))
    assert.ok(html.includes('5.00'))
    assert.ok(html.includes('Bangla I'))
  })

  it('Test 8: generates Download PDF sheet with clean filename title and HTML escaping', () => {
    const html = buildResultSheetHtml(
      { ...officialResult, studentName: '<script>alert(1)</script>Rahim' },
      { isBn: false, mode: 'pdf' }
    )
    assert.ok(html.includes('<title>HSC_Result_145892_2024</title>'))
    assert.ok(html.includes('Save as PDF'))
    assert.equal(html.includes('<script>alert(1)</script>'), false)
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;Rahim'))
  })
})

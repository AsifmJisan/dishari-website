import type { HscResultData } from './chat-session'
import { escapeHtml } from './sanitize'

const BOARD_LABELS: Record<string, { bn: string; en: string }> = {
  dhaka: { bn: 'ঢাকা', en: 'Dhaka' },
  chittagong: { bn: 'চট্টগ্রাম', en: 'Chattogram' },
  chattogram: { bn: 'চট্টগ্রাম', en: 'Chattogram' },
  rajshahi: { bn: 'রাজশাহী', en: 'Rajshahi' },
  comilla: { bn: 'কুমিল্লা', en: 'Cumilla' },
  cumilla: { bn: 'কুমিল্লা', en: 'Cumilla' },
  barishal: { bn: 'বরিশাল', en: 'Barishal' },
  barisal: { bn: 'বরিশাল', en: 'Barishal' },
  sylhet: { bn: 'সিলেট', en: 'Sylhet' },
  dinajpur: { bn: 'দিনাজপুর', en: 'Dinajpur' },
  mymensingh: { bn: 'ময়মনসিংহ', en: 'Mymensingh' },
  jessore: { bn: 'যশোর', en: 'Jashore' },
  madrasah: { bn: 'মাদ্রাসা', en: 'Madrasah' },
  technical: { bn: 'কারিগরি', en: 'Technical' },
}

export function formatBoardDisplay(board: string, isBn: boolean): string {
  const key = (board || '').trim().toLowerCase()
  const entry = BOARD_LABELS[key]
  if (entry) return isBn ? entry.bn : entry.en
  return board || ''
}

export function buildResultSheetHtml(
  result: HscResultData,
  options: { isBn: boolean; mode: 'print' | 'pdf' }
): string {
  const { isBn, mode } = options
  const examLabel = escapeHtml((result.examType || 'EXAM').toUpperCase())
  const yearLabel = escapeHtml(result.examYear || '')
  const boardText = escapeHtml(formatBoardDisplay(result.board, isBn))
  const studentName = escapeHtml(result.studentName || '')
  const roll = escapeHtml(result.roll || '')
  const registration = escapeHtml(result.registration || '')
  const fatherName = escapeHtml(result.fatherName || '')
  const motherName = escapeHtml(result.motherName || '')
  const group = escapeHtml(result.group || '')
  const institutionName = escapeHtml(result.institutionName || '')
  const gpaText = typeof result.gpa === 'number' && !Number.isNaN(result.gpa) ? result.gpa.toFixed(2) : '—'
  const gradeText = escapeHtml(result.grade || '')
  const passed = result.resultStatus === 'passed'
  const statusText = passed
    ? isBn
      ? 'উত্তীর্ণ (PASSED)'
      : 'PASSED'
    : isBn
      ? 'অনুত্তীর্ণ (FAILED)'
      : 'FAILED'

  const fileTitle = `${examLabel}_Result_${roll}_${yearLabel}`
  const generatedDate = escapeHtml(new Date().toLocaleDateString(isBn ? 'bn-BD' : 'en-GB'))

  const subjectsRows =
    Array.isArray(result.subjects) && result.subjects.length > 0
      ? result.subjects
          .map(
            (s, i) => `
          <tr class="${i % 2 === 0 ? 'even' : 'odd'}">
            <td class="mono">${escapeHtml(s.code)}</td>
            <td>${escapeHtml(s.name)}</td>
            <td class="center bold">${escapeHtml(s.grade)}</td>
            <td class="center mono">${typeof s.gpa === 'number' ? s.gpa.toFixed(2) : '—'}</td>
          </tr>`
          )
          .join('')
      : ''

  const pdfHintBanner =
    mode === 'pdf'
      ? `<div class="no-print pdf-banner">${
          isBn
            ? 'PDF সংরক্ষণ করতে প্রিন্ট ডায়ালগে Destination থেকে <strong>"Save as PDF"</strong> নির্বাচন করুন।'
            : 'To save as PDF, select <strong>"Save as PDF"</strong> as the Destination in the print dialog.'
        }</div>`
      : ''

  return `<!DOCTYPE html>
<html lang="${isBn ? 'bn' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${fileTitle}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 16px;
      font-family: 'Noto Sans Bengali', 'Segoe UI', Arial, sans-serif;
      color: #171717;
      background: #ffffff;
      line-height: 1.5;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      border: 1.5px solid #006A4E;
      padding: 24px 28px;
      background: #ffffff;
    }
    .header {
      border-bottom: 2px solid #006A4E;
      padding-bottom: 14px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }
    .brand {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #006A4E;
    }
    h1 {
      margin: 4px 0 2px;
      font-size: 20px;
      font-weight: 800;
      color: #111827;
    }
    .sub {
      font-size: 12px;
      color: #52525b;
    }
    .status-badge {
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 800;
      color: #ffffff;
      background: ${passed ? '#006A4E' : '#C8102E'};
      white-space: nowrap;
    }
    .gpa-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      padding: 12px 16px;
      margin-bottom: 18px;
    }
    .gpa-value {
      font-size: 28px;
      font-weight: 900;
      color: #006A4E;
    }
    .grade-pill {
      display: inline-block;
      padding: 4px 12px;
      font-size: 15px;
      font-weight: 800;
      color: #ffffff;
      background: ${passed ? '#006A4E' : '#C8102E'};
    }
    table.info-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 18px;
      font-size: 13px;
    }
    table.info-table th,
    table.info-table td {
      border: 1px solid #d4d4d8;
      padding: 7px 10px;
      text-align: left;
    }
    table.info-table th {
      width: 24%;
      background: #f4f4f5;
      color: #3f3f46;
      font-weight: 700;
    }
    .section-title {
      font-size: 13px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #006A4E;
      border-left: 4px solid #006A4E;
      padding-left: 8px;
      margin: 18px 0 10px;
    }
    table.subjects-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }
    table.subjects-table th,
    table.subjects-table td {
      border: 1px solid #d4d4d8;
      padding: 6px 10px;
    }
    table.subjects-table thead th {
      background: #006A4E;
      color: #ffffff;
      font-weight: 700;
      text-align: left;
    }
    table.subjects-table tr.odd {
      background: #fafafa;
    }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    .center { text-align: center !important; }
    .bold { font-weight: 700; }
    .footer {
      margin-top: 22px;
      padding-top: 10px;
      border-top: 1px solid #e4e4e7;
      font-size: 11px;
      color: #71717a;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .pdf-banner {
      max-width: 780px;
      margin: 0 auto 12px;
      padding: 10px 14px;
      background: #ecfdf5;
      border: 1px solid #6ee7b7;
      font-size: 12px;
      color: #065f46;
    }
    @media print {
      body { padding: 0; }
      .sheet { border: 1.5px solid #006A4E; max-width: 100%; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  ${pdfHintBanner}
  <main class="sheet">
    <header class="header">
      <div>
        <div class="brand">${isBn ? 'দিশারী (DISHARI) — অফিশিয়াল ফলাফল বিবরণী' : 'DISHARI — OFFICIAL EXAMINATION RESULT SHEET'}</div>
        <h1>${examLabel} ${isBn ? 'পরীক্ষার ফলাফল' : 'Examination Result'} — ${yearLabel}</h1>
        <div class="sub">${isBn ? 'শিক্ষা বোর্ড:' : 'Education Board:'} ${boardText}</div>
      </div>
      <div class="status-badge">${statusText}</div>
    </header>

    <section class="gpa-strip">
      <div>
        <div class="sub">${isBn ? 'প্রাপ্ত জিপিএ (GPA)' : 'Grade Point Average (GPA)'}</div>
        <div class="gpa-value">${gpaText}</div>
      </div>
      <div class="grade-pill">${isBn ? 'গ্রেড:' : 'Grade:'} ${gradeText}</div>
    </section>

    <table class="info-table">
      <tbody>
        ${studentName ? `<tr><th>${isBn ? 'শিক্ষার্থীর নাম' : 'Student Name'}</th><td colspan="3" class="bold">${studentName}</td></tr>` : ''}
        <tr>
          <th>${isBn ? 'রোল নম্বর' : 'Roll Number'}</th>
          <td class="mono bold">${roll}</td>
          <th>${isBn ? 'রেজিস্ট্রেশন নম্বর' : 'Registration No.'}</th>
          <td class="mono bold">${registration || '—'}</td>
        </tr>
        <tr>
          <th>${isBn ? 'পরীক্ষার নাম' : 'Examination'}</th>
          <td class="bold">${examLabel}</td>
          <th>${isBn ? 'পাশের সাল' : 'Passing Year'}</th>
          <td class="mono bold">${yearLabel}</td>
        </tr>
        <tr>
          <th>${isBn ? 'শিক্ষা বোর্ড' : 'Education Board'}</th>
          <td>${boardText}</td>
          <th>${isBn ? 'বিভাগ' : 'Group'}</th>
          <td>${group || '—'}</td>
        </tr>
        ${institutionName ? `<tr><th>${isBn ? 'শিক্ষা প্রতিষ্ঠান' : 'Institution'}</th><td colspan="3">${institutionName}</td></tr>` : ''}
        ${fatherName || motherName ? `
        <tr>
          <th>${isBn ? 'পিতার নাম' : "Father's Name"}</th>
          <td>${fatherName || '—'}</td>
          <th>${isBn ? 'মাতার নাম' : "Mother's Name"}</th>
          <td>${motherName || '—'}</td>
        </tr>` : ''}
      </tbody>
    </table>

    ${
      subjectsRows
        ? `
      <div class="section-title">${isBn ? 'বিষয়ভিত্তিক গ্রেড বিবরণী' : 'Subject-Wise Grade Sheet'}</div>
      <table class="subjects-table">
        <thead>
          <tr>
            <th style="width: 16%;">${isBn ? 'কোড' : 'Code'}</th>
            <th>${isBn ? 'বিষয়ের নাম' : 'Subject'}</th>
            <th class="center" style="width: 16%;">${isBn ? 'গ্রেড' : 'Grade'}</th>
            <th class="center" style="width: 16%;">${isBn ? 'জিপিএ' : 'GPA'}</th>
          </tr>
        </thead>
        <tbody>${subjectsRows}</tbody>
      </table>`
        : ''
    }

    <footer class="footer">
      <span>${isBn ? 'উৎস: বাংলাদেশ শিক্ষা বোর্ড অফিশিয়াল ফলাফল পোর্টাল' : 'Source: Official Bangladesh Education Board Result Portal'}</span>
      <span>${isBn ? 'মুদ্রণের তারিখ:' : 'Printed:'} ${generatedDate}</span>
    </footer>
  </main>
  <script>
    window.onload = function () {
      setTimeout(function () { window.print(); }, 150);
    };
  </script>
</body>
</html>`
}

export function openPrintableResultSheet(
  result: HscResultData,
  isBn: boolean,
  mode: 'print' | 'pdf'
): boolean {
  if (typeof window === 'undefined') return false
  const win = window.open('', '_blank', 'noopener,noreferrer')
  if (!win) return false
  const html = buildResultSheetHtml(result, { isBn, mode })
  win.document.open()
  win.document.write(html)
  win.document.close()
  return true
}

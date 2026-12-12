/**
 * Manual 15-question Bangla/English golden eval for Jonobondhu AI Chat.
 * Run with a real GEMINI_API_KEY or GROQ_API_KEY configured in server/.env:
 *   pnpm --filter server exec tsx scripts/chat-eval.ts
 */
import dotenv from 'dotenv'
import { pool } from '../src/db.js'
import { handleJonobondhuChat } from '../src/chat/handler.js'
import type { ChatLang } from '../src/chat/types.js'

dotenv.config()

interface EvalCase {
  id: number
  lang: ChatLang
  slug: string
  question: string
  checkType: 'fee' | 'docs' | 'portal'
}

const GOLDEN_CASES: EvalCase[] = [
  { id: 1, lang: 'bn', slug: 'passport', question: 'ই-পাসপোর্ট করার সরকারি ফি কত?', checkType: 'fee' },
  { id: 2, lang: 'en', slug: 'passport', question: 'What documents are required for e-Passport?', checkType: 'docs' },
  { id: 3, lang: 'bn', slug: 'nid-correction', question: 'এনআইডি সংশোধন করতে কী কী কাগজ লাগে?', checkType: 'docs' },
  { id: 4, lang: 'en', slug: 'nid-correction', question: 'How much is the fee for NID correction?', checkType: 'fee' },
  { id: 5, lang: 'bn', slug: 'birth-registration', question: 'জন্ম নিবন্ধন করতে কী কী কাগজপত্র লাগবে?', checkType: 'docs' },
  { id: 6, lang: 'en', slug: 'birth-registration', question: 'What is the fee for birth registration?', checkType: 'fee' },
  { id: 7, lang: 'bn', slug: 'driving-license', question: 'ড্রাইভিং লাইসেন্স করার ফি কত?', checkType: 'fee' },
  { id: 8, lang: 'en', slug: 'driving-license', question: 'What documents do I need for a driving license?', checkType: 'docs' },
  { id: 9, lang: 'bn', slug: 'tin-certificate', question: 'ই-টিআইএন সার্টিফিকেট করতে কত টাকা লাগে?', checkType: 'fee' },
  { id: 10, lang: 'en', slug: 'tin-certificate', question: 'Where is the official portal for e-TIN?', checkType: 'portal' },
  { id: 11, lang: 'bn', slug: 'police-clearance', question: 'পুলিশ ক্লিয়ারেন্সের ফি কত?', checkType: 'fee' },
  { id: 12, lang: 'en', slug: 'police-clearance', question: 'What documents are needed for police clearance?', checkType: 'docs' },
  { id: 13, lang: 'bn', slug: 'land-mutation', question: 'জমির নামজারি করতে কী কী কাগজ লাগে?', checkType: 'docs' },
  { id: 14, lang: 'en', slug: 'trade-license', question: 'How much does a trade license cost?', checkType: 'fee' },
  { id: 15, lang: 'bn', slug: 'passport-renewal', question: 'পাসপোর্ট নবায়নের ফি কত এবং কোন পোর্টালে আবেদন করব?', checkType: 'fee' },
]

function extractDigitsOrTokens(text: string): string[] {
  const bnToEn = text.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))
  const nums = bnToEn.match(/\d[\d,]*/g) || []
  return nums.map((n) => n.replace(/,/g, ''))
}

async function main() {
  if (!process.env.GEMINI_API_KEY && !process.env.GROQ_API_KEY) {
    console.error('Set GEMINI_API_KEY or GROQ_API_KEY in server/.env before running chat-eval.')
    process.exit(1)
  }

  const { rows } = await pool.query('SELECT slug, fee, required_docs, official_url FROM services')
  const bySlug = new Map<string, any>(rows.map((r) => [r.slug, r]))

  let passed = 0
  for (const tc of GOLDEN_CASES) {
    const svc = bySlug.get(tc.slug)
    if (!svc) {
      console.log(`[SKIP] #${tc.id} (${tc.slug}): not found in services table`)
      continue
    }

    const res = await handleJonobondhuChat({
      message: tc.question,
      lang: tc.lang,
      userId: null,
    })

    let ok = res.source === 'ai' && res.reply.trim().length > 15
    if (ok && tc.checkType === 'fee') {
      const expectedNums = extractDigitsOrTokens(String(svc.fee))
      const replyNums = extractDigitsOrTokens(res.reply)
      if (expectedNums.length > 0) {
        ok = expectedNums.some((n) => replyNums.includes(n))
      }
    } else if (ok && tc.checkType === 'docs' && Array.isArray(svc.required_docs) && svc.required_docs.length > 0) {
      // Reply should mention at least one keyword from required_docs or generic document guidance
      const replyLower = res.reply.toLowerCase()
      ok = svc.required_docs.some((doc: any) => {
        const text = typeof doc === 'string' ? doc : String(doc?.name_bn || doc?.name_en || doc?.title || '')
        const words = text.split(/\s+/).filter((w) => w.length >= 3)
        return words.some((w) => replyLower.includes(w.toLowerCase()))
      })
    } else if (ok && tc.checkType === 'portal' && svc.official_url) {
      const host = new URL(svc.official_url).hostname.replace(/^www\./, '')
      ok = res.reply.toLowerCase().includes(host.toLowerCase())
    }

    if (ok) passed += 1
    console.log(
      `[${ok ? 'PASS' : 'FAIL'}] #${tc.id} (${tc.lang}/${tc.slug}/${tc.checkType}) provider=${res.provider}`
    )
    if (!ok) {
      console.log(`   Expected from catalog -> fee="${svc.fee}" portal="${svc.official_url}"`)
      console.log(`   Got reply -> ${res.reply.slice(0, 180)}...`)
    }
  }

  console.log(`\nSummary: ${passed}/${GOLDEN_CASES.length} passed.`)
  await pool.end()
  process.exit(passed === GOLDEN_CASES.length ? 0 : 1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

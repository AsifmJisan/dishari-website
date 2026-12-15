import { pool } from '../db.js'
import { getDhakaDateString } from './systemPrompt.js'
import type { ChatAction, ChatActionType, ChatLang, NavCard, ToolDeclaration } from './types.js'

export interface NavAllowlistEntry extends NavCard {
  key: string
}

export const NAV_ALLOWLIST: Record<string, NavAllowlistEntry> = {
  home: {
    key: 'home',
    url: '/',
    titleBn: 'দিশারী হোম পেজ',
    titleEn: 'Home Page',
    breadcrumbBn: 'নেভিবার → হোম',
    breadcrumbEn: 'Navbar → Home',
  },
  services: {
    key: 'services',
    url: '/services',
    titleBn: 'সকল সরকারি সেবা',
    titleEn: 'All Services Directory',
    breadcrumbBn: 'নেভিবার → সেবা সমূহ',
    breadcrumbEn: 'Navbar → Services',
  },
  jonobondhu: {
    key: 'jonobondhu',
    url: '/jonobondhu',
    titleBn: 'জনবন্ধু AI সহকারী',
    titleEn: 'Jonobondhu AI Assistant',
    breadcrumbBn: 'নেভিবার → জনবন্ধু',
    breadcrumbEn: 'Navbar → Jonobondhu',
  },
  opportunities: {
    key: 'opportunities',
    url: '/opportunities',
    titleBn: 'সরকারি সুযোগ ও অনুদান',
    titleEn: 'Government Opportunities',
    breadcrumbBn: 'নেভিবার → সরকারি সুযোগ',
    breadcrumbEn: 'Navbar → Opportunities',
  },
  dashboard: {
    key: 'dashboard',
    url: '/dashboard',
    titleBn: 'নাগরিক ড্যাশবোর্ড',
    titleEn: 'Citizen Dashboard',
    breadcrumbBn: 'নেভিবার → ড্যাশবোর্ড',
    breadcrumbEn: 'Navbar → Dashboard',
  },
  locker: {
    key: 'locker',
    url: '/dashboard?tab=locker',
    titleBn: 'সুরক্ষিত ডিজিটাল লকার',
    titleEn: 'Document Locker',
    breadcrumbBn: 'ড্যাশবোর্ড → ডিজিটাল লকার',
    breadcrumbEn: 'Dashboard → Document Locker',
  },
  applications: {
    key: 'applications',
    url: '/dashboard?tab=applications',
    titleBn: 'আমার আবেদনসমূহ',
    titleEn: 'My Applications',
    breadcrumbBn: 'ড্যাশবোর্ড → আমার আবেদন',
    breadcrumbEn: 'Dashboard → My Applications',
  },
  deadlines: {
    key: 'deadlines',
    url: '/dashboard?tab=deadlines',
    titleBn: 'ডেডলাইন রাডার',
    titleEn: 'Deadlines Radar',
    breadcrumbBn: 'ড্যাশবোর্ড → ডেডলাইন রাডার',
    breadcrumbEn: 'Dashboard → Deadlines Radar',
  },
  settings: {
    key: 'settings',
    url: '/dashboard?tab=settings',
    titleBn: 'প্রোফাইল সেটিংস',
    titleEn: 'Profile Settings',
    breadcrumbBn: 'ড্যাশবোর্ড → সেটিংস',
    breadcrumbEn: 'Dashboard → Settings',
  },
  about: {
    key: 'about',
    url: '/about',
    titleBn: 'আমাদের সম্পর্কে',
    titleEn: 'About Dishari',
    breadcrumbBn: 'নেভিবার → সম্পর্কে',
    breadcrumbEn: 'Navbar → About',
  },
  login: {
    key: 'login',
    url: '/login',
    titleBn: 'নাগরিক প্রবেশ (লগইন)',
    titleEn: 'Citizen Login',
    breadcrumbBn: 'নেভিবার → লগইন',
    breadcrumbEn: 'Navbar → Login',
  },
  register: {
    key: 'register',
    url: '/register',
    titleBn: 'নাগরিক নিবন্ধন',
    titleEn: 'Citizen Registration',
    breadcrumbBn: 'নেভিবার → নিবন্ধন',
    breadcrumbEn: 'Navbar → Register',
  },
}

// Known service slugs from the Dishari catalog
const SERVICE_NAV_ALLOWLIST: Record<string, { titleBn: string; titleEn: string }> = {
  'ssc-hsc-marksheet': { titleBn: 'এসএসসি ও এইচএসসি মার্কশিট / ফলাফল', titleEn: 'SSC & HSC Marksheet / Result' },
  'nid-correction': { titleBn: 'এনআইডি সংশোধন', titleEn: 'NID Correction' },
  passport: { titleBn: 'ই-পাসপোর্ট আবেদন', titleEn: 'e-Passport Application' },
  'passport-renewal': { titleBn: 'পাসপোর্ট নবায়ন', titleEn: 'Passport Renewal' },
  'birth-registration': { titleBn: 'জন্ম নিবন্ধন', titleEn: 'Birth Registration' },
  'birth-registration-correction': {
    titleBn: 'জন্ম নিবন্ধন সংশোধন',
    titleEn: 'Birth Registration Correction',
  },
  'death-registration': { titleBn: 'মৃত্যু নিবন্ধন', titleEn: 'Death Registration' },
  'overseas-welfare-card': { titleBn: 'প্রবাসী কল্যাণ কার্ড', titleEn: 'Overseas Welfare Card' },
  'land-mutation': { titleBn: 'জমির নামজারি', titleEn: 'Land Mutation' },
  'land-khatian': { titleBn: 'জমির খতিয়ান / ই-পর্চা', titleEn: 'Land Khatian / e-Porcha' },
  'land-tax': { titleBn: 'ভূমি উন্নয়ন কর', titleEn: 'Land Development Tax' },
  'mouza-map': { titleBn: 'মৌজা ম্যাপ', titleEn: 'Mouza Map' },
  'driving-license': { titleBn: 'ড্রাইভিং লাইসেন্স', titleEn: 'Driving License' },
  'vehicle-fitness': { titleBn: 'যানবাহন ফিটনেস', titleEn: 'Vehicle Fitness' },
  'police-clearance': { titleBn: 'পুলিশ ক্লিয়ারেন্স', titleEn: 'Police Clearance' },
  'tin-certificate': { titleBn: 'ই-টিআইএন সনদ', titleEn: 'e-TIN Certificate' },
  'tax-return': { titleBn: 'আয়কর রিটার্ন', titleEn: 'Income Tax Return' },
  'trade-license': { titleBn: 'ট্রেড লাইসেন্স', titleEn: 'Trade License' },
  'bmet-smart-card': { titleBn: 'বিএমইটি স্মার্ট কার্ড', titleEn: 'BMET Smart Card' },
  'widow-allowance': { titleBn: 'বিধবা ভাতা', titleEn: 'Widow Allowance' },
  'old-age-allowance': { titleBn: 'বয়স্ক ভাতা', titleEn: 'Old Age Allowance' },
  'disability-allowance': { titleBn: 'প্রতিবন্ধী ভাতা', titleEn: 'Disability Allowance' },
  scholarship: { titleBn: 'উপবৃত্তি আবেদন', titleEn: 'Scholarship Application' },
  'maternity-allowance': { titleBn: 'মাতৃত্বকালীন ভাতা', titleEn: 'Maternity Allowance' },
  'warishan-certificate': { titleBn: 'ওয়ারিশান সনদ', titleEn: 'Warishan Certificate' },
  'suborno-nagorik-card': { titleBn: 'সুবর্ণ নাগরিক কার্ড', titleEn: 'Suborno Nagorik Card' },
  'rjsc-company-registration': { titleBn: 'কোম্পানি নিবন্ধন (RJSC)', titleEn: 'Company Registration (RJSC)' },
  'board-certificate-duplicate': { titleBn: 'বোর্ড সনদ ডুপ্লিকেট', titleEn: 'Board Certificate Duplicate' },
  'school-admission': { titleBn: 'স্কুল ভর্তি', titleEn: 'School Admission' },
  'telemedicine-16263': { titleBn: 'স্বাস্থ্য বাতায়ন ১৬২৬৩', titleEn: 'Telemedicine 16263' },
  'vaccination-certificate': { titleBn: 'টিকা সনদ', titleEn: 'Vaccination Certificate' },
}

export function resolveAllowedNavigation(key: string): NavCard | null {
  const clean = String(key || '').trim().toLowerCase()
  if (!clean) return null

  if (NAV_ALLOWLIST[clean]) {
    const entry = NAV_ALLOWLIST[clean]
    return {
      url: entry.url,
      titleBn: entry.titleBn,
      titleEn: entry.titleEn,
      breadcrumbBn: entry.breadcrumbBn,
      breadcrumbEn: entry.breadcrumbEn,
    }
  }

  const normalizedSlug = clean.startsWith('services/') ? clean.slice('services/'.length) : clean
  if (SERVICE_NAV_ALLOWLIST[normalizedSlug]) {
    const svc = SERVICE_NAV_ALLOWLIST[normalizedSlug]
    return {
      url: `/services/${normalizedSlug}`,
      titleBn: svc.titleBn,
      titleEn: svc.titleEn,
      breadcrumbBn: `সেবা সমূহ → ${svc.titleBn}`,
      breadcrumbEn: `Services → ${svc.titleEn}`,
    }
  }

  return null
}

const KNOWN_DEADLINES = [
  { id: 'tax-return', titleBn: 'আয়কর রিটার্ন জমা', titleEn: 'Income Tax Return Filing', deadline: '2026-11-30' },
  { id: 'scholarship', titleBn: 'উপবৃত্তি আবেদন', titleEn: 'Scholarship Application', deadline: '2026-12-15' },
  { id: 'land-tax', titleBn: 'ভূমি উন্নয়ন কর পরিশোধ', titleEn: 'Land Development Tax Payment', deadline: '2027-06-30' },
]

export const CHAT_TOOL_DECLARATIONS: ToolDeclaration[] = [
  {
    name: 'search_services',
    description: 'Search Dishari government service catalog by Bangla or English query. Returns top 5 matching services.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search keywords in Bangla or English' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_service_details',
    description: 'Get full official guide details (fee, processing time, required documents, steps, portalUrl, lastVerified) for a service slug.',
    parameters: {
      type: 'object',
      properties: {
        slug: { type: 'string', description: 'Service slug such as passport, nid-correction, birth-registration' },
      },
      required: ['slug'],
    },
  },
  {
    name: 'get_my_overview',
    description: 'Get logged-in citizen overview: document types in locker (no numbers), active application/autofill tasks, and upcoming deadlines.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'suggest_navigation',
    description: 'Attach a Dishari navigation card for a known sitemap key (e.g., passport, nid-correction, birth-registration, locker, dashboard, services, deadlines). Never auto-navigates.',
    parameters: {
      type: 'object',
      properties: {
        key: { type: 'string', description: 'Allowed Dishari page key or service slug' },
      },
      required: ['key'],
    },
  },
  {
    name: 'offer_action',
    description: 'Offer an interactive button for the user to click in chat: start_autofill, start_result_lookup, or open_locker.',
    parameters: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['start_autofill', 'start_result_lookup', 'open_locker'] },
        serviceSlug: { type: 'string', description: 'Optional service slug for start_autofill (e.g. birth-registration)' },
      },
      required: ['type'],
    },
  },
]

export interface ToolExecutionContext {
  userId: number | null
  lang: ChatLang
  queryFn?: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>
  now?: Date
  onNavCard: (card: NavCard) => void
  onAction: (action: ChatAction) => void
}

const SLUG_RE = /^[a-z0-9-]{2,80}$/
const ACTION_TYPES = new Set<ChatActionType>(['start_autofill', 'start_result_lookup', 'open_locker'])

export async function executeChatTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<unknown> {
  const dbQuery = ctx.queryFn ?? ((sql: string, params?: unknown[]) => pool.query(sql, params))

  switch (name) {
    case 'search_services': {
      const rawQuery = typeof args?.query === 'string' ? args.query.trim() : ''
      if (!rawQuery || rawQuery.length > 120) {
        return { error: 'Invalid query argument (must be 1-120 characters).' }
      }
      const like = `%${rawQuery}%`
      const { rows } = await dbQuery(
        `SELECT slug, name_bn, name_en, category, fee, processing_time_bn
         FROM services
         WHERE slug ILIKE $1 OR name_bn ILIKE $1 OR name_en ILIKE $1 OR category ILIKE $1
         ORDER BY id ASC
         LIMIT 5`,
        [like]
      )
      return {
        results: rows.map((r) => ({
          slug: r.slug,
          title: ctx.lang === 'bn' ? r.name_bn : r.name_en,
          category: r.category,
          summary: `${r.fee} (${r.processing_time_bn})`,
        })),
      }
    }

    case 'get_service_details': {
      const slug = typeof args?.slug === 'string' ? args.slug.trim().toLowerCase() : ''
      if (!SLUG_RE.test(slug)) {
        return { error: 'Invalid slug argument.' }
      }
      const { rows } = await dbQuery(
        `SELECT slug, name_bn, name_en, category, fee, fee_note_bn, processing_time_bn,
                official_url, apply_location_bn, required_docs, steps, created_at
         FROM services
         WHERE slug = $1
         LIMIT 1`,
        [slug]
      )
      if (!rows.length) {
        return { found: false, slug }
      }
      const r = rows[0]
      return {
        found: true,
        slug: r.slug,
        nameBn: r.name_bn,
        nameEn: r.name_en,
        category: r.category,
        fee: r.fee,
        feeNoteBn: r.fee_note_bn ?? null,
        processingTimeBn: r.processing_time_bn,
        documents: Array.isArray(r.required_docs) ? r.required_docs : [],
        steps: Array.isArray(r.steps) ? r.steps : [],
        portalUrl: r.official_url ?? null,
        applyLocationBn: r.apply_location_bn ?? null,
        lastVerified: r.created_at ? new Date(r.created_at).toISOString().slice(0, 10) : null,
      }
    }

    case 'get_my_overview': {
      if (ctx.userId === null) {
        return { requiresLogin: true }
      }
      const docRes = await dbQuery(
        `SELECT DISTINCT doc_type FROM documents WHERE user_id = $1 ORDER BY doc_type ASC`,
        [ctx.userId]
      )
      const appRes = await dbQuery(
        `SELECT docket_id, service_slug, service_name_bn, service_name_en, status, checkpoint, tracking_number, updated_at
         FROM applications
         WHERE user_id = $1
         ORDER BY updated_at DESC
         LIMIT 5`,
        [ctx.userId]
      )
      const todayStr = getDhakaDateString(ctx.now)
      const deadlines = KNOWN_DEADLINES.map((d) => ({
        id: d.id,
        title: ctx.lang === 'bn' ? d.titleBn : d.titleEn,
        deadline: d.deadline,
        status: d.deadline < todayStr ? 'মেয়াদ শেষ' : 'upcoming',
      }))

      return {
        requiresLogin: false,
        documentTypes: docRes.rows.map((r) => String(r.doc_type)),
        activeTasks: appRes.rows.map((a) => ({
          docketId: a.docket_id,
          serviceSlug: a.service_slug,
          serviceName: ctx.lang === 'bn' ? a.service_name_bn : a.service_name_en,
          status: a.status,
          checkpoint: a.checkpoint ?? null,
          hasTrackingNumber: Boolean(a.tracking_number),
        })),
        deadlines,
      }
    }

    case 'suggest_navigation': {
      const key = typeof args?.key === 'string' ? args.key.trim() : ''
      if (!key || key.length > 100) {
        return { ok: false, error: 'Invalid navigation key.' }
      }
      const card = resolveAllowedNavigation(key)
      if (!card) {
        return { ok: false, error: 'Navigation key is not in allowlist.' }
      }
      ctx.onNavCard(card)
      return { ok: true, navCard: card }
    }

    case 'offer_action': {
      const type = typeof args?.type === 'string' ? (args.type.trim() as ChatActionType) : null
      if (!type || !ACTION_TYPES.has(type)) {
        return { ok: false, error: 'Invalid action type.' }
      }
      const serviceSlug =
        typeof args?.serviceSlug === 'string' && SLUG_RE.test(args.serviceSlug.trim())
          ? args.serviceSlug.trim()
          : undefined

      const labels: Record<ChatActionType, { bn: string; en: string }> = {
        start_autofill: { bn: 'অটো-ফিল শুরু করুন', en: 'Start Autofill' },
        start_result_lookup: { bn: 'প্রবেশপত্র আপলোড ও ফলাফল দেখুন', en: 'Upload Admit Card & Check Result' },
        open_locker: { bn: 'ডকুমেন্ট লকার খুলুন', en: 'Open Document Locker' },
      }

      const action: ChatAction = {
        type,
        label: ctx.lang === 'bn' ? labels[type].bn : labels[type].en,
        ...(type === 'start_autofill' ? { args: { serviceSlug: serviceSlug || 'birth-registration' } } : {}),
      }
      ctx.onAction(action)
      return { ok: true, action }
    }

    default:
      return { error: `Unknown tool: ${name}` }
  }
}

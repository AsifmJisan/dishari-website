export interface EmbedPortalConfig {
  slug: string
  portalHost: string
  liveUrl: string
  mockUrl: string
  titleBn: string
  titleEn: string
}

export const PORTAL_ALLOWLIST_BY_SLUG: Record<string, string> = {
  'ssc-hsc-marksheet': 'https://www.educationboardresults.gov.bd/',
  'birth-registration': 'https://bdris.gov.bd/br/application',
  'birth-registration-correction': 'https://bdris.gov.bd/',
  'death-registration': 'https://bdris.gov.bd/',
  'nid-correction': 'https://services.nidw.gov.bd/',
  passport: 'https://www.epassport.gov.bd/',
  'passport-renewal': 'https://www.epassport.gov.bd/',
  'police-clearance': 'https://pcc.police.gov.bd/',
  'tin-certificate': 'https://secure.incometax.gov.bd/',
  'tax-return': 'https://etaxnbr.gov.bd/',
  'driving-license': 'https://bsp.brta.gov.bd/',
  'vehicle-fitness': 'https://bsp.brta.gov.bd/',
  'land-mutation': 'https://mutation.land.gov.bd/',
  'land-khatian': 'https://eporcha.gov.bd/',
  'land-tax': 'https://ldtax.gov.bd/',
}

export function resolveAllowlistedPortalUrl(slug: string): string | null {
  const clean = String(slug || '').trim().toLowerCase()
  return PORTAL_ALLOWLIST_BY_SLUG[clean] ?? null
}

export const EMBED_PORTAL_ALLOWLIST: Record<string, EmbedPortalConfig> = {
  'birth-registration': {
    slug: 'birth-registration',
    portalHost: 'bdris.gov.bd',
    liveUrl: 'https://bdris.gov.bd/br/application',
    mockUrl: '/mock/bdris/index.html',
    titleBn: 'নতুন জন্ম নিবন্ধন আবেদন',
    titleEn: 'New Birth Registration Application',
  },
}

export function getEmbedPortalConfig(slug: string): EmbedPortalConfig | null {
  return EMBED_PORTAL_ALLOWLIST[slug] ?? null
}

export function isEmbedPortalEnabled(): boolean {
  return process.env.NEXT_PUBLIC_EMBED_PORTAL === 'true'
}

export function isValidSameOriginMessage(
  event: Pick<MessageEvent, 'source' | 'origin'>,
  expectedOrigin: string,
  expectedWindow: unknown
): boolean {
  if (!expectedOrigin) return false
  return event.source === expectedWindow && event.origin === expectedOrigin
}

export type EmbeddedMode = 'detecting' | 'embedded' | 'copy_assist' | 'fallback_prompt' | 'tab_handoff'

export interface DocketFieldDef {
  key: string
  labelBn: string
  labelEn: string
  isFile?: boolean
}

export interface DocketGroupDef {
  id: 'office' | 'child' | 'parents' | 'documents'
  titleBn: string
  titleEn: string
  fields: DocketFieldDef[]
}

export const BIRTH_REG_DOCKET_GROUPS: DocketGroupDef[] = [
  {
    id: 'office',
    titleBn: '১. অফিস ও ডেলিভারি ঠিকানা',
    titleEn: '1. Office & Delivery Address',
    fields: [
      { key: 'office.division', labelBn: 'বিভাগ', labelEn: 'Division' },
      { key: 'office.district', labelBn: 'জেলা', labelEn: 'District' },
      { key: 'office.upazila', labelBn: 'উপজেলা / সিটি কর্পোরেশন', labelEn: 'Upazila / City Corporation' },
      { key: 'office.officeName', labelBn: 'নিবন্ধক কার্যালয়', labelEn: 'Registrar Office' },
      { key: 'office.deliveryAddress', labelBn: 'ডেলিভারির ঠিকানা', labelEn: 'Delivery Address' },
    ],
  },
  {
    id: 'child',
    titleBn: '২. শিশুর তথ্য',
    titleEn: '2. Child Details',
    fields: [
      { key: 'child.nameBn', labelBn: 'শিশুর নাম (বাংলা)', labelEn: 'Child Name (Bangla)' },
      { key: 'child.nameEn', labelBn: 'শিশুর নাম (ইংরেজি)', labelEn: 'Child Name (English)' },
      { key: 'child.dob', labelBn: 'জন্ম তারিখ', labelEn: 'Date of Birth' },
      { key: 'child.gender', labelBn: 'লিঙ্গ', labelEn: 'Gender' },
      { key: 'child.birthCountry', labelBn: 'জন্মের দেশ', labelEn: 'Birth Country' },
      { key: 'child.birthOrder', labelBn: 'কততম সন্তান', labelEn: 'Birth Order' },
      { key: 'child.addressBn', labelBn: 'জন্মস্থানের ঠিকানা (বাংলা)', labelEn: 'Address (Bangla)' },
      { key: 'child.addressEn', labelBn: 'জন্মস্থানের ঠিকানা (ইংরেজি)', labelEn: 'Address (English)' },
    ],
  },
  {
    id: 'parents',
    titleBn: '৩. মাতা ও পিতার তথ্য',
    titleEn: '3. Parents Details',
    fields: [
      { key: 'father.nameBn', labelBn: 'পিতার নাম (বাংলা)', labelEn: 'Father Name (Bangla)' },
      { key: 'father.nameEn', labelBn: 'পিতার নাম (ইংরেজি)', labelEn: 'Father Name (English)' },
      { key: 'father.nid', labelBn: 'পিতার এনআইডি / জন্ম নিবন্ধন', labelEn: 'Father NID / BRN' },
      { key: 'father.nationality', labelBn: 'পিতার জাতীয়তা', labelEn: 'Father Nationality' },
      { key: 'mother.nameBn', labelBn: 'মাতার নাম (বাংলা)', labelEn: 'Mother Name (Bangla)' },
      { key: 'mother.nameEn', labelBn: 'মাতার নাম (ইংরেজি)', labelEn: 'Mother Name (English)' },
      { key: 'mother.nid', labelBn: 'মাতার এনআইডি / জন্ম নিবন্ধন', labelEn: 'Mother NID / BRN' },
      { key: 'mother.nationality', labelBn: 'মাতার জাতীয়তা', labelEn: 'Mother Nationality' },
    ],
  },
  {
    id: 'documents',
    titleBn: '৪. কাগজপত্র',
    titleEn: '4. Documents',
    fields: [
      { key: 'documents.hospital_certificate', labelBn: 'হাসপাতালের জন্ম সনদ / টিকা কার্ড', labelEn: 'Hospital Birth Certificate', isFile: true },
    ],
  },
]

export interface EmbeddedRunState {
  runId?: string | null
  status: string
  currentStepIndex: number
  totalSteps: number
  stepLabelBn: string
  lastActionBn?: string | null
  checkpointMessageBn: string | null
  needsYou?: {
    kind: string
    messageBn: string
    fieldFrom?: string
    candidates?: string[]
  } | null
  errorKind?: string | null
  trackingNumber: string | null
  filledCount: number
  totalFieldCount: number
}

export interface EmbeddedPanelView {
  screen: 'idle' | 'running' | 'needs_you' | 'review' | 'done' | 'stopped_error'
  stepIndex: number
  totalSteps: number
  stepLabelBn: string
  lastActionBn: string
  filledCount: number
  unfilledCount: number
  progressPercent: number
  needsYouMessageBn: string | null
  needsYouKind: string | null
  candidates: string[]
  fieldFrom?: string
  trackingNumber: string | null
}

export function selectEmbeddedPanelView(state: EmbeddedRunState | null): EmbeddedPanelView {
  if (!state || state.status === 'idle') {
    return {
      screen: 'idle',
      stepIndex: 0,
      totalSteps: 4,
      stepLabelBn: 'প্রস্তুত',
      lastActionBn: 'সরকারি ফর্ম প্রস্তুত হচ্ছে…',
      filledCount: 0,
      unfilledCount: 0,
      progressPercent: 0,
      needsYouMessageBn: null,
      needsYouKind: null,
      candidates: [],
      trackingNumber: null,
    }
  }

  let screen: EmbeddedPanelView['screen'] = 'idle'
  if (state.status === 'starting' || state.status === 'filling') screen = 'running'
  else if (
    state.status === 'waiting_captcha' ||
    state.status === 'waiting_otp' ||
    state.status === 'waiting_payment'
  ) {
    screen = 'needs_you'
  } else if (state.status === 'needs_review') screen = 'review'
  else if (state.status === 'completed') screen = 'done'
  else if (state.status === 'stopped' || state.status === 'error') screen = 'stopped_error'

  const total = Math.max(state.totalFieldCount || 0, state.filledCount || 0)
  const filled = state.filledCount || 0
  const unfilled = Math.max(0, total - filled)
  const pct = total > 0 ? Math.min(100, Math.round((filled / total) * 100)) : 0

  return {
    screen,
    stepIndex: state.currentStepIndex || 1,
    totalSteps: state.totalSteps || 4,
    stepLabelBn: state.stepLabelBn || 'ফর্ম পূরণ',
    lastActionBn: state.lastActionBn || state.stepLabelBn || 'ফর্ম পূরণ চলছে…',
    filledCount: filled,
    unfilledCount: unfilled,
    progressPercent: pct,
    needsYouMessageBn: state.needsYou?.messageBn || state.checkpointMessageBn || null,
    needsYouKind: state.needsYou?.kind || (state.status === 'waiting_payment' ? 'payment' : state.status === 'waiting_otp' ? 'otp' : state.status === 'waiting_captcha' ? 'captcha' : null),
    candidates: state.needsYou?.candidates || [],
    fieldFrom: state.needsYou?.fieldFrom,
    trackingNumber: state.trackingNumber,
  }
}

import { signScopedToken } from '../fillTokens.js'
import type {
  BuildPlanParams,
  FillFileItem,
  FillPlanResponse,
  MissingFieldItem,
  ServiceAutomationDef,
  SuggestedValueItem,
} from './types.js'

const BN_TO_EN_CHAR: Record<string, string> = {
  অ: 'o', আ: 'a', ই: 'i', ঈ: 'ee', উ: 'u', ঊ: 'oo', এ: 'e', ঐ: 'oi', ও: 'o', ঔ: 'ou',
  ক: 'k', খ: 'kh', গ: 'g', ঘ: 'gh', ঙ: 'ng',
  চ: 'ch', ছ: 'chh', জ: 'j', ঝ: 'jh', ঞ: 'n',
  ট: 't', ঠ: 'th', ড: 'd', ঢ: 'dh', ণ: 'n',
  ত: 't', থ: 'th', দ: 'd', ধ: 'dh', ন: 'n',
  প: 'p', ফ: 'f', ব: 'b', ভ: 'bh', ম: 'm',
  য: 'j', র: 'r', ল: 'l', শ: 'sh', ষ: 'sh', স: 's', হ: 'h',
  'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ং': 'ng', 'ঃ': 'h', 'ঁ': '',
  'া': 'a', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou', '্': '',
}

export function transliterateBnToEn(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((word) => {
      const latin = Array.from(word)
        .map((ch) => BN_TO_EN_CHAR[ch] ?? ch)
        .join('')
        .replace(/[^a-zA-Z0-9-]/g, '')
      return latin ? latin.charAt(0).toUpperCase() + latin.slice(1) : ''
    })
    .filter(Boolean)
    .join(' ')
}

export function normalizeDateToIso(raw?: string): string | undefined {
  if (!raw) return undefined
  const s = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s)
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  }
  return undefined
}

interface FieldDef {
  field: string
  labelBn: string
  labelEn: string
  hint: string
}

const BIRTH_REG_REQUIRED_FIELDS: FieldDef[] = [
  { field: 'office.division', labelBn: 'বিভাগ', labelEn: 'Division', hint: 'প্রোফাইল বা ঠিকানা থেকে নির্বাচন করুন' },
  { field: 'office.district', labelBn: 'জেলা', labelEn: 'District', hint: 'প্রোফাইল বা ঠিকানা থেকে নির্বাচন করুন' },
  { field: 'office.upazila', labelBn: 'উপজেলা / সিটি কর্পোরেশন', labelEn: 'Upazila / City Corp', hint: 'ঠিকানার তথ্য দিন' },
  { field: 'office.officeName', labelBn: 'নিবন্ধক কার্যালয়', labelEn: 'Registrar Office', hint: 'নিবন্ধন অফিসের নাম লিখুন' },
  { field: 'office.deliveryAddress', labelBn: 'ডেলিভারি ঠিকানা', labelEn: 'Delivery Address', hint: 'বর্তমান ঠিকানা দিন' },
  { field: 'child.nameBn', labelBn: 'শিশুর নাম (বাংলায়)', labelEn: 'Child Name (Bangla)', hint: 'জন্ম সনদ বা ইনপুট থেকে দিন' },
  { field: 'child.nameEn', labelBn: 'শিশুর নাম (ইংরেজিতে)', labelEn: 'Child Name (English)', hint: 'ইংরেজি বানান নিশ্চিত করুন' },
  { field: 'child.dob', labelBn: 'জন্ম তারিখ', labelEn: 'Date of Birth', hint: 'জন্ম তারিখ লিখুন (YYYY-MM-DD)' },
  { field: 'child.gender', labelBn: 'লিঙ্গ', labelEn: 'Gender', hint: 'পুরুষ বা নারী নির্বাচন করুন' },
  { field: 'child.birthCountry', labelBn: 'জন্মস্থান (দেশ)', labelEn: 'Birth Country', hint: 'বাংলাদেশ বা অন্য দেশ' },
  { field: 'child.addressBn', labelBn: 'স্থায়ী ঠিকানা (বাংলায়)', labelEn: 'Permanent Address (Bangla)', hint: 'NID বা প্রোফাইল থেকে' },
  { field: 'child.addressEn', labelBn: 'স্থায়ী ঠিকানা (English)', labelEn: 'Permanent Address (English)', hint: 'ইংরেজিতে ঠিকানা লিখুন' },
  { field: 'father.nameBn', labelBn: 'পিতার নাম (বাংলায়)', labelEn: 'Father Name (Bangla)', hint: 'পিতার NID আপলোড করুন' },
  { field: 'father.nameEn', labelBn: 'পিতার নাম (English)', labelEn: 'Father Name (English)', hint: 'পিতার নামের ইংরেজি বানান' },
  { field: 'father.nid', labelBn: 'পিতার এনআইডি / জন্ম নিবন্ধন', labelEn: 'Father NID / BRN', hint: 'পিতার NID নম্বর' },
  { field: 'father.nationality', labelBn: 'পিতার জাতীয়তা', labelEn: 'Father Nationality', hint: 'বাংলাদেশী' },
  { field: 'mother.nameBn', labelBn: 'মাতার নাম (বাংলায়)', labelEn: 'Mother Name (Bangla)', hint: 'মাতার NID আপলোড করুন' },
  { field: 'mother.nameEn', labelBn: 'মাতার নাম (English)', labelEn: 'Mother Name (English)', hint: 'মাতার নামের ইংরেজি বানান' },
  { field: 'mother.nid', labelBn: 'মাতার এনআইডি / জন্ম নিবন্ধন', labelEn: 'Mother NID / BRN', hint: 'মাতার NID নম্বর' },
  { field: 'mother.nationality', labelBn: 'মাতার জাতীয়তা', labelEn: 'Mother Nationality', hint: 'বাংলাদেশী' },
]

export function buildBirthRegistrationPlan(params: BuildPlanParams): FillPlanResponse {
  const { user, documents, overrides = {}, apiBaseUrl, secret } = params

  const nidFront = documents.find((d) => d.doc_type === 'nid_front')
  const nidBack = documents.find((d) => d.doc_type === 'nid_back')
  const birthCert = documents.find((d) => d.doc_type === 'birth_certificate')
  const hospitalCert =
    documents.find((d) => d.doc_type === 'hospital_certificate') || birthCert || nidFront

  const nidMeta = nidFront?.extracted_meta ?? {}
  const nidBackMeta = nidBack?.extracted_meta ?? {}
  const birthMeta = birthCert?.extracted_meta ?? {}
  const profile = user.profile_data ?? {}

  const values: Record<string, string> = {}
  const suggested: SuggestedValueItem[] = []

  const setIfPresent = (key: string, val?: unknown) => {
    if (typeof val === 'string' && val.trim()) {
      values[key] = val.trim()
    }
  }

  const rawAddress = (profile.address_bn || birthMeta.address || nidBackMeta.address || nidMeta.address) as
    | string
    | undefined
  if (rawAddress) {
    setIfPresent('office.deliveryAddress', rawAddress)
    setIfPresent('child.addressBn', rawAddress)
    if (rawAddress.includes('ঢাকা') || rawAddress.toLowerCase().includes('dhaka')) {
      values['office.division'] = 'ঢাকা'
      values['office.district'] = 'ঢাকা'
    }
  }

  setIfPresent('office.division', profile.division)
  setIfPresent('office.district', profile.district)
  setIfPresent('office.upazila', profile.upazila)
  setIfPresent('office.officeName', profile.office_name)

  const childBn = (profile.full_name_bn || birthMeta.name || nidMeta.name || user.full_name) as string | undefined
  setIfPresent('child.nameBn', childBn)
  if (profile.full_name_en || birthMeta.name_en || nidMeta.name_en) {
    setIfPresent('child.nameEn', profile.full_name_en || birthMeta.name_en || nidMeta.name_en)
  } else if (childBn) {
    const translit = transliterateBnToEn(childBn)
    if (translit) {
      values['child.nameEn'] = translit
      suggested.push({
        field: 'child.nameEn',
        value: translit,
        suggested: true,
        labelBn: 'শিশুর নাম (ইংরেজি)',
        labelEn: 'Child Name (English)',
      })
    }
  }

  setIfPresent('child.dob', normalizeDateToIso((profile.dob || birthMeta.dob || nidMeta.dob) as string | undefined))
  setIfPresent('child.gender', profile.gender || birthMeta.gender || nidMeta.gender)
  setIfPresent('child.birthCountry', profile.birth_country || 'বাংলাদেশ')
  setIfPresent('child.birthOrder', profile.birth_order || '1')

  if (profile.address_en) {
    setIfPresent('child.addressEn', profile.address_en)
  } else if (rawAddress) {
    const addrEn = transliterateBnToEn(rawAddress)
    if (addrEn) {
      values['child.addressEn'] = addrEn
      suggested.push({
        field: 'child.addressEn',
        value: addrEn,
        suggested: true,
        labelBn: 'স্থায়ী ঠিকানা (English)',
        labelEn: 'Permanent Address (English)',
      })
    }
  }

  const fatherBn = (profile.father_name_bn || nidMeta.father_name || birthMeta.father_name) as string | undefined
  setIfPresent('father.nameBn', fatherBn)
  if (profile.father_name_en) {
    setIfPresent('father.nameEn', profile.father_name_en)
  } else if (fatherBn) {
    const t = transliterateBnToEn(fatherBn)
    if (t) {
      values['father.nameEn'] = t
      suggested.push({
        field: 'father.nameEn',
        value: t,
        suggested: true,
        labelBn: 'পিতার নাম (English)',
        labelEn: 'Father Name (English)',
      })
    }
  }
  setIfPresent('father.nid', profile.father_nid || nidMeta.id_number)
  setIfPresent('father.nationality', profile.father_nationality || 'বাংলাদেশী')

  const motherBn = (profile.mother_name_bn || nidMeta.mother_name || birthMeta.mother_name) as string | undefined
  setIfPresent('mother.nameBn', motherBn)
  if (profile.mother_name_en) {
    setIfPresent('mother.nameEn', profile.mother_name_en)
  } else if (motherBn) {
    const t = transliterateBnToEn(motherBn)
    if (t) {
      values['mother.nameEn'] = t
      suggested.push({
        field: 'mother.nameEn',
        value: t,
        suggested: true,
        labelBn: 'মাতার নাম (English)',
        labelEn: 'Mother Name (English)',
      })
    }
  }
  setIfPresent('mother.nid', profile.mother_nid)
  setIfPresent('mother.nationality', profile.mother_nationality || 'বাংলাদেশী')

  for (const [k, v] of Object.entries(overrides)) {
    if (typeof v === 'string' && v.trim()) {
      values[k] = v.trim()
    }
  }

  const files: FillFileItem[] = []
  if (hospitalCert) {
    const { token, expiresAt } = signScopedToken(
      {
        scope: 'fill_file',
        userId: user.id,
        docId: hospitalCert.id,
        serviceSlug: 'birth-registration',
      },
      900,
      secret
    )
    files.push({
      key: 'documents.hospital_certificate',
      signedUrl: `${apiBaseUrl.replace(/\/$/, '')}/api/fill-files/${token}`,
      expiresAt,
      fileName: hospitalCert.file_name,
      mimeType: hospitalCert.mime_type,
    })
  }

  const missing: MissingFieldItem[] = []
  let filled = 0
  for (const def of BIRTH_REG_REQUIRED_FIELDS) {
    if (values[def.field] && values[def.field].trim() !== '') {
      filled += 1
    } else {
      missing.push(def)
    }
  }

  const total = BIRTH_REG_REQUIRED_FIELDS.length + 1
  if (files.length > 0) {
    filled += 1
  } else {
    missing.push({
      field: 'documents.hospital_certificate',
      labelBn: 'হাসপাতালের জন্ম সনদ / টিকা কার্ড',
      labelEn: 'Hospital Birth Certificate',
      hint: 'ডকুমেন্ট লকারে আপলোড করুন',
    })
  }

  return {
    serviceSlug: 'birth-registration',
    values,
    files,
    missing,
    suggested,
    coverage: { filled, total },
  }
}

export const birthRegistrationService: ServiceAutomationDef = {
  slug: 'birth-registration',
  automation: 'full',
  questions: [],
  buildPlan: buildBirthRegistrationPlan,
}

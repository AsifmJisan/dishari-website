import { signScopedToken } from '../fillTokens.js'
import { normalizeDateToIso } from './birth-registration.js'
import type {
  BuildPlanParams,
  FillFileItem,
  FillPlanResponse,
  MissingFieldItem,
  ServiceAutomationDef,
  ServiceQuestion,
} from './types.js'

export const NID_CORRECTION_QUESTIONS: ServiceQuestion[] = [
  {
    key: 'name',
    labelBn: 'নাম (বাংলা / ইংরেজি)',
    labelEn: 'Name (Bangla / English)',
    docTypes: ['educational_transcript', 'birth_certificate'],
  },
  {
    key: 'father_name',
    labelBn: 'পিতার নাম',
    labelEn: "Father's Name",
    docTypes: ['educational_transcript', 'birth_certificate', 'nid_front'],
  },
  {
    key: 'mother_name',
    labelBn: 'মাতার নাম',
    labelEn: "Mother's Name",
    docTypes: ['educational_transcript', 'birth_certificate', 'nid_front'],
  },
  {
    key: 'dob',
    labelBn: 'জন্ম তারিখ',
    labelEn: 'Date of Birth',
    docTypes: ['educational_transcript', 'birth_certificate'],
  },
  {
    key: 'blood_group',
    labelBn: 'রক্তের গ্রুপ',
    labelEn: 'Blood Group',
    docTypes: ['other'],
  },
  {
    key: 'address',
    labelBn: 'ঠিকানা',
    labelEn: 'Address',
    docTypes: ['citizenship_certificate', 'other'],
  },
]

interface CorrectionFieldMeta {
  questionKey: string
  currentKey: string
  newKey: string
  labelBn: string
  labelEn: string
  hint: string
}

const CORRECTION_FIELD_META: CorrectionFieldMeta[] = [
  {
    questionKey: 'name',
    currentKey: 'current.nameBn',
    newKey: 'new.nameBn',
    labelBn: 'নতুন নাম (বাংলায়)',
    labelEn: 'New Name (Bangla)',
    hint: 'সঠিক বাংলা নাম লিখুন',
  },
  {
    questionKey: 'name',
    currentKey: 'current.nameEn',
    newKey: 'new.nameEn',
    labelBn: 'নতুন নাম (ইংরেজিতে)',
    labelEn: 'New Name (English)',
    hint: 'সঠিক ইংরেজি নাম লিখুন',
  },
  {
    questionKey: 'father_name',
    currentKey: 'current.fatherName',
    newKey: 'new.fatherName',
    labelBn: 'পিতার সঠিক নাম',
    labelEn: "Correct Father's Name",
    hint: 'সঠিক পিতার নাম লিখুন',
  },
  {
    questionKey: 'mother_name',
    currentKey: 'current.motherName',
    newKey: 'new.motherName',
    labelBn: 'মাতার সঠিক নাম',
    labelEn: "Correct Mother's Name",
    hint: 'সঠিক মাতার নাম লিখুন',
  },
  {
    questionKey: 'dob',
    currentKey: 'current.dob',
    newKey: 'new.dob',
    labelBn: 'সঠিক জন্ম তারিখ',
    labelEn: 'Correct Date of Birth',
    hint: 'YYYY-MM-DD',
  },
  {
    questionKey: 'blood_group',
    currentKey: 'current.bloodGroup',
    newKey: 'new.bloodGroup',
    labelBn: 'সঠিক রক্তের গ্রুপ',
    labelEn: 'Correct Blood Group',
    hint: 'যেমন: O+, A+, B+',
  },
  {
    questionKey: 'address',
    currentKey: 'current.address',
    newKey: 'new.address',
    labelBn: 'নতুন ঠিকানা',
    labelEn: 'New Address',
    hint: 'সঠিক ঠিকানা লিখুন',
  },
]

export function buildNidCorrectionPlan(params: BuildPlanParams): FillPlanResponse {
  const { user, documents, overrides = {}, selected = [], apiBaseUrl, secret } = params

  const nidFront = documents.find((d) => d.doc_type === 'nid_front')
  const nidBack = documents.find((d) => d.doc_type === 'nid_back')
  const eduDoc = documents.find((d) => d.doc_type === 'educational_transcript')
  const birthDoc = documents.find((d) => d.doc_type === 'birth_certificate')
  const citizenDoc = documents.find((d) => d.doc_type === 'citizenship_certificate')

  const nidMeta = nidFront?.extracted_meta ?? {}
  const nidBackMeta = nidBack?.extracted_meta ?? {}
  const eduMeta = eduDoc?.extracted_meta ?? {}
  const birthMeta = birthDoc?.extracted_meta ?? {}
  const profile = user.profile_data ?? {}

  const values: Record<string, string> = {}
  const setIfPresent = (key: string, val?: unknown) => {
    if (typeof val === 'string' && val.trim()) {
      values[key] = val.trim()
    }
  }

  // Current values prefilled from scanned NID / profile
  setIfPresent('current.nameBn', nidMeta.name || profile.full_name_bn || user.full_name)
  setIfPresent('current.nameEn', nidMeta.name_en || profile.full_name_en)
  setIfPresent('current.fatherName', nidMeta.father_name || profile.father_name_bn)
  setIfPresent('current.motherName', nidMeta.mother_name || profile.mother_name_bn)
  setIfPresent('current.dob', normalizeDateToIso((nidMeta.dob || profile.dob) as string | undefined))
  setIfPresent('current.bloodGroup', nidMeta.blood_group || profile.blood_group)
  setIfPresent('current.address', nidBackMeta.address || nidMeta.address || profile.address_bn)

  // Candidate new values from supporting documents if available
  setIfPresent('new.nameBn', eduMeta.name || birthMeta.name)
  setIfPresent('new.nameEn', eduMeta.name_en || birthMeta.name_en)
  setIfPresent('new.fatherName', eduMeta.father_name || birthMeta.father_name)
  setIfPresent('new.motherName', eduMeta.mother_name || birthMeta.mother_name)
  setIfPresent('new.dob', normalizeDateToIso((eduMeta.dob || birthMeta.dob) as string | undefined))

  for (const [k, v] of Object.entries(overrides)) {
    if (typeof v === 'string' && v.trim()) {
      values[k] = v.trim()
    }
  }

  const activeSelected = selected.length > 0 ? selected : ['name']

  const files: FillFileItem[] = []
  const supportingDocs = [eduDoc, birthDoc, citizenDoc, nidFront].filter(Boolean)
  const primarySupport = supportingDocs[0]
  if (primarySupport) {
    const { token, expiresAt } = signScopedToken(
      {
        scope: 'fill_file',
        userId: user.id,
        docId: primarySupport.id,
        serviceSlug: 'nid-correction',
      },
      900,
      secret
    )
    files.push({
      key: 'documents.supporting_doc',
      signedUrl: `${apiBaseUrl.replace(/\/$/, '')}/api/fill-files/${token}`,
      expiresAt,
      fileName: primarySupport.file_name,
      mimeType: primarySupport.mime_type,
    })
  }

  const relevantFields = CORRECTION_FIELD_META.filter((f) => activeSelected.includes(f.questionKey))
  const missing: MissingFieldItem[] = []
  let filled = 0
  for (const f of relevantFields) {
    if (values[f.newKey] && values[f.newKey].trim() !== '') {
      filled += 1
    } else {
      missing.push({
        field: f.newKey,
        labelBn: f.labelBn,
        labelEn: f.labelEn,
        hint: f.hint,
      })
    }
  }

  const total = relevantFields.length + 1
  if (files.length > 0) {
    filled += 1
  } else {
    missing.push({
      field: 'documents.supporting_doc',
      labelBn: 'সহায়ক প্রমাণপত্র (এসএসসি সনদ / জন্ম নিবন্ধন)',
      labelEn: 'Supporting Document (SSC / Birth Certificate)',
      hint: 'ডকুমেন্ট লকারে আপলোড করুন',
    })
  }

  return {
    serviceSlug: 'nid-correction',
    values,
    selected: activeSelected,
    files,
    missing,
    suggested: [],
    coverage: { filled, total },
  }
}

export const nidCorrectionService: ServiceAutomationDef = {
  slug: 'nid-correction',
  automation: 'assist',
  questions: NID_CORRECTION_QUESTIONS,
  buildPlan: buildNidCorrectionPlan,
}

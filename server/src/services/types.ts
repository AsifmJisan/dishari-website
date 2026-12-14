export interface LockerDocumentRow {
  id: number
  user_id: number
  doc_type: string
  file_name: string
  mime_type: string
  extracted_meta?: Record<string, any> | null
}

export interface UserRow {
  id: number
  full_name: string
  phone?: string
  email?: string | null
  citizen_id?: string
  profile_data?: Record<string, string> | null
}

export interface MissingFieldItem {
  field: string
  labelBn: string
  labelEn: string
  hint: string
}

export interface SuggestedValueItem {
  field: string
  value: string
  suggested: true
  labelBn: string
  labelEn: string
}

export interface FillFileItem {
  key: string
  signedUrl: string
  expiresAt: string
  fileName: string
  mimeType: string
}

export interface FillPlanResponse {
  serviceSlug: string
  values: Record<string, string>
  selected?: string[]
  files: FillFileItem[]
  missing: MissingFieldItem[]
  suggested: SuggestedValueItem[]
  coverage: {
    filled: number
    total: number
  }
}

export interface ServiceQuestion {
  key: string
  labelBn: string
  labelEn: string
  docTypes: string[]
}

export interface BuildPlanParams {
  user: UserRow
  documents: LockerDocumentRow[]
  overrides?: Record<string, string>
  selected?: string[]
  apiBaseUrl: string
  secret?: string
}

export interface ServiceAutomationDef {
  slug: string
  automation: 'full' | 'assist' | 'guide'
  questions: ServiceQuestion[]
  buildPlan: (params: BuildPlanParams) => FillPlanResponse
}

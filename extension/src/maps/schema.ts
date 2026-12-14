import { z } from 'zod'

export const FieldSchema = z.object({
  from: z.string(),
  selector: z.string(),
  liveSelector: z.string().optional(),
  type: z.enum(['text', 'textarea', 'select', 'radio', 'checkbox', 'date', 'file']),
  labelBn: z.string(),
  labelEn: z.string(),
  format: z.enum(['YYYY-MM-DD', 'DD/MM/YYYY', 'DD-MM-YYYY']).optional(),
  valueMap: z.record(z.string()).optional(),
  optionalKey: z.string().optional(),
  enableSelector: z.string().optional(),
  liveEnableSelector: z.string().optional(),
})

export const StepDetectSchema = z.object({
  urlIncludes: z.string().optional(),
  selector: z.string().optional(),
  liveSelector: z.string().optional(),
  textIncludes: z.string().optional(),
})

export const StepSchema = z.object({
  id: z.string(),
  stepNumber: z.number().int().positive(),
  phase: z.enum(['before_form', 'form']).optional(),
  requiresLogin: z.boolean().optional(),
  final: z.boolean().optional(),
  clickSelector: z.string().optional(),
  liveClickSelector: z.string().optional(),
  clickTextIncludes: z.string().optional(),
  titleBn: z.string(),
  titleEn: z.string(),
  detect: StepDetectSchema,
  fields: z.array(FieldSchema),
  next: z
    .object({
      selector: z.string(),
      liveSelector: z.string().optional(),
      autoClick: z.boolean().default(true),
    })
    .optional(),
})

export const CheckpointSchema = z.object({
  type: z.enum(['login', 'face_verification', 'captcha', 'otp', 'payment', 'review_submit']),
  detect: z.object({
    selectors: z.array(z.string()).optional(),
    selector: z.string().optional(),
    liveSelector: z.string().optional(),
    textIncludes: z.string().optional(),
  }),
})

export const FormFieldMapSchema = z.object({
  service: z.string(),
  env: z.enum(['mock', 'live']),
  entryUrls: z.object({
    mock: z.string().url(),
    live: z.string().url(),
  }),
  steps: z.array(StepSchema),
  checkpoints: z.array(CheckpointSchema),
  neverClick: z.array(z.string()).optional(),
  success: z.object({
    detectSelector: z.string(),
    liveDetectSelector: z.string().optional(),
    trackingRegex: z.string(),
  }),
})

export type FormFieldMap = z.infer<typeof FormFieldMapSchema>
export type FormStep = z.infer<typeof StepSchema>
export type FormField = z.infer<typeof FieldSchema>
export type FormCheckpoint = z.infer<typeof CheckpointSchema>

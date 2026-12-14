import { birthRegistrationService } from './birth-registration.js'
import { nidCorrectionService } from './nid-correction.js'
import type { BuildPlanParams, FillPlanResponse, ServiceAutomationDef } from './types.js'

const SERVICE_REGISTRY: Record<string, ServiceAutomationDef> = {
  'birth-registration': birthRegistrationService,
  'nid-correction': nidCorrectionService,
}

export function getServiceFillDef(slug: string): ServiceAutomationDef | null {
  return SERVICE_REGISTRY[slug] ?? null
}

export function buildFillPlanForService(
  params: BuildPlanParams & { serviceSlug: string }
): FillPlanResponse | null {
  const def = getServiceFillDef(params.serviceSlug)
  if (!def) return null
  return def.buildPlan(params)
}

export * from './types.js'

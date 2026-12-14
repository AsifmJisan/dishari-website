import { buildFillPlanForService, type BuildPlanParams, type FillPlanResponse } from './services/index.js'

export { transliterateBnToEn } from './services/birth-registration.js'
export * from './services/types.js'
export const SUPPORTED_AUTOFILL_SERVICES = new Set(['birth-registration', 'nid-correction'])

export function buildFillPlan(
  params: BuildPlanParams & { serviceSlug: string }
): FillPlanResponse {
  const plan = buildFillPlanForService(params)
  if (!plan) {
    throw new Error(`Unsupported autofill service: ${params.serviceSlug}`)
  }
  return plan
}

import { buildFillPlanForService, type BuildPlanParams, type FillPlanResponse } from './services/index.js'

export { transliterateBnToEn } from './services/birth-registration.js'
export * from './services/types.js'

export function buildFillPlan(
  params: BuildPlanParams & { serviceSlug: string }
): FillPlanResponse {
  const plan = buildFillPlanForService(params)
  if (!plan) {
    throw new Error(`Unsupported autofill service: ${params.serviceSlug}`)
  }
  return plan
}

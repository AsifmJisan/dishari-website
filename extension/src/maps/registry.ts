import birthRegMapRaw from './birth-registration.json'

export type ServiceFieldMap = typeof birthRegMapRaw

const SERVICE_MAP_REGISTRY: Record<string, ServiceFieldMap> = {
  'birth-registration': birthRegMapRaw,
}

export function getServiceMap(serviceSlug: string): ServiceFieldMap | null {
  if (typeof serviceSlug !== 'string') return null
  const key = serviceSlug.trim().toLowerCase()
  return Object.prototype.hasOwnProperty.call(SERVICE_MAP_REGISTRY, key)
    ? SERVICE_MAP_REGISTRY[key]
    : null
}

export function listSupportedServiceSlugs(): string[] {
  return Object.keys(SERVICE_MAP_REGISTRY)
}

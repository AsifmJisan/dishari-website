export interface DocsConfig {
  isPublic: boolean
  startDate: string
  endDate: string
  lastUpdated: string
}

let docsConfigStore: DocsConfig = {
  isPublic: true,
  startDate: '2026-06-10T00:00:00Z',
  endDate: '2026-06-14T23:59:59Z',
  lastUpdated: new Date().toISOString(),
}

export const getDocsConfig = (): DocsConfig => ({ ...docsConfigStore })

export const setDocsConfig = (config: Partial<DocsConfig>): void => {
  docsConfigStore = {
    ...docsConfigStore,
    ...config,
    lastUpdated: new Date().toISOString(),
  }
}

export const isDocsAccessible = (): boolean => {
  if (!docsConfigStore.isPublic) return false
  const now = Date.now()
  const start = new Date(docsConfigStore.startDate).getTime()
  const end = new Date(docsConfigStore.endDate).getTime()
  return now >= start && now <= end
}

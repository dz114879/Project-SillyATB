export type BootstrapTaskStatus = 'pending' | 'running' | 'success' | 'warning' | 'error'

export type BootstrapResourceKind = 'image' | 'audio' | 'placeholder'

export interface BootstrapResourceItem {
  url: string
  isRemote: boolean
}

export interface BootstrapTaskMetrics {
  totalCount: number
  successCount: number
  failureCount: number
  warningCount: number
  timeoutCount: number
  remoteCount: number
}

export interface BootstrapTaskDefinition {
  id: string
  labelKey: string
  kind: BootstrapResourceKind
  resources: BootstrapResourceItem[]
  detailKey?: string
}

export interface BootstrapTaskState extends BootstrapTaskDefinition {
  status: BootstrapTaskStatus
  durationMs: number
  warning?: string
  detail?: string
  metrics: BootstrapTaskMetrics
}

export interface PreloadResourceGroupResult {
  status: Extract<BootstrapTaskStatus, 'success' | 'warning' | 'error'>
  durationMs: number
  warning?: string
  detail?: string
  metrics: BootstrapTaskMetrics
}

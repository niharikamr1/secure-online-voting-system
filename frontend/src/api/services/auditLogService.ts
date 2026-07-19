import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface AuditLogItem {
  logId: number
  actorType: string
  actorId: string
  action: string
  ipAddress: string | null
  createdAt: string
}

export const auditLogService = {
  getAll: (): Promise<ApiResponse<AuditLogItem[]>> =>
    apiClient
      .get<ApiResponse<AuditLogItem[]>>(API.ADMIN.AUDIT_LOGS)
      .then((r) => r.data),
}

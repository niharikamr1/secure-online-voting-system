import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface ConstituencyItem {
  constituencyId: number
  constituencyName: string
  state: string
  createdAt: string
}

export interface ConstituencyCreatedData {
  constituencyId: number
}

export interface CreateConstituencyPayload {
  constituencyName: string
  state: string
}

export const constituencyService = {
  getAll: (): Promise<ApiResponse<ConstituencyItem[]>> =>
    apiClient
      .get<ApiResponse<ConstituencyItem[]>>(API.ADMIN.CONSTITUENCIES)
      .then((r) => r.data),

  create: (payload: CreateConstituencyPayload): Promise<ApiResponse<ConstituencyCreatedData>> =>
    apiClient
      .post<ApiResponse<ConstituencyCreatedData>>(API.ADMIN.CONSTITUENCIES, payload)
      .then((r) => r.data),
}

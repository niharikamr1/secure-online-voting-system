import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface VoterItem {
  voterId: string
  fullName: string
  email: string
  constituencyId: number
  constituencyName: string
  activated: boolean
  createdAt: string
}

export interface CreateVoterPayload {
  voterId: string
  aadhaarNumber: string
  fullName: string
  email: string
  constituencyId: number
}

export const voterService = {
  getAll: (): Promise<ApiResponse<VoterItem[]>> =>
    apiClient
      .get<ApiResponse<VoterItem[]>>(API.ADMIN.VOTERS)
      .then((r) => r.data),

  create: (payload: CreateVoterPayload): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.ADMIN.VOTERS, payload)
      .then((r) => r.data),
}

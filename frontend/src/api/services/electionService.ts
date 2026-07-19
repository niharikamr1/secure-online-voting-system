import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export type ElectionStatus = 'DRAFT' | 'ACTIVE' | 'CLOSED' | 'PUBLISHED'

export interface ElectionItem {
  electionId: number
  electionName: string
  status: ElectionStatus
  startTime: string
  endTime: string
  createdAt: string
}

export interface ElectionCreatedData {
  electionId: number
  status: string
}

export interface CreateElectionPayload {
  electionName: string
  startTime: string
  endTime: string
}

export const electionService = {
  getAll: (): Promise<ApiResponse<ElectionItem[]>> =>
    apiClient
      .get<ApiResponse<ElectionItem[]>>(API.ADMIN.ELECTIONS)
      .then((r) => r.data),

  getAvailableForVoter: (): Promise<ApiResponse<ElectionItem[]>> =>
    apiClient
      .get<ApiResponse<ElectionItem[]>>(API.VOTER.ELECTIONS)
      .then((r) => r.data),

  create: (payload: CreateElectionPayload): Promise<ApiResponse<ElectionCreatedData>> =>
    apiClient
      .post<ApiResponse<ElectionCreatedData>>(API.ADMIN.ELECTIONS, payload)
      .then((r) => r.data),

  open: (id: number): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.ADMIN.ELECTION_OPEN(id))
      .then((r) => r.data),

  close: (id: number): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.ADMIN.ELECTION_CLOSE(id))
      .then((r) => r.data),
}

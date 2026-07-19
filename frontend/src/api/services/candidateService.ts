import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'
import type { ElectionStatus } from './electionService'

export interface CandidateItem {
  candidateId: number
  candidateName: string
  partyName: string
  constituencyId: number
  constituencyName: string
  electionId: number
  electionName: string
  electionStatus: ElectionStatus
  createdAt: string
}

export interface CandidateCreatedData {
  candidateId: number
}

export interface CreateCandidatePayload {
  candidateName: string
  partyName: string
  electionId: number
  constituencyId: number
}

export const candidateService = {
  getAll: (): Promise<ApiResponse<CandidateItem[]>> =>
    apiClient
      .get<ApiResponse<CandidateItem[]>>(API.ADMIN.CANDIDATES)
      .then((r) => r.data),

  getByElection: (electionId: number): Promise<ApiResponse<CandidateItem[]>> =>
    apiClient
      .get<ApiResponse<CandidateItem[]>>(API.CANDIDATES(electionId))
      .then((r) => r.data),

  create: (payload: CreateCandidatePayload): Promise<ApiResponse<CandidateCreatedData>> =>
    apiClient
      .post<ApiResponse<CandidateCreatedData>>(API.ADMIN.CANDIDATES, payload)
      .then((r) => r.data),

  deleteCandidate: (candidateId: number): Promise<ApiResponse<null>> =>
    apiClient
      .delete<ApiResponse<null>>(`${API.ADMIN.CANDIDATES}/${candidateId}`)
      .then((r) => r.data),
}

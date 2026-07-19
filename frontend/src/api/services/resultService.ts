import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface CandidateResultEntry {
  rank: number
  candidateId: number
  candidateName: string
  partyName: string
  constituencyName: string
  voteCount: number
}

export interface ElectionResultData {
  electionId: number
  electionName: string
  status: string
  publishedAt: string | null
  results: CandidateResultEntry[]
}

export const resultService = {
  publish: (id: number): Promise<ApiResponse<ElectionResultData>> =>
    apiClient
      .post<ApiResponse<ElectionResultData>>(API.ADMIN.RESULTS_PUBLISH(id))
      .then((r) => r.data),

  getResults: (id: number): Promise<ApiResponse<ElectionResultData>> =>
    apiClient
      .get<ApiResponse<ElectionResultData>>(API.RESULTS(id))
      .then((r) => r.data),
}

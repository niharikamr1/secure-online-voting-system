import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface CastVotePayload {
  electionId: number
  candidateId: number
}

export const voteService = {
  castVote: (payload: CastVotePayload): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.VOTES, payload)
      .then((r) => r.data),
}

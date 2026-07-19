import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface VoterProfile {
  voterId: string
  fullName: string
  email: string
  constituency: string
  isActivated: boolean
  registeredAt: string
}

export interface ParticipationStatus {
  electionId: number
  hasVoted: boolean
  votedAt: string | null
}

export const voterProfileService = {
  getProfile: (): Promise<ApiResponse<VoterProfile>> =>
    apiClient
      .get<ApiResponse<VoterProfile>>(API.VOTER.PROFILE)
      .then((r) => r.data),

  getParticipationStatus: (electionId: number): Promise<ApiResponse<ParticipationStatus>> =>
    apiClient
      .get<ApiResponse<ParticipationStatus>>(API.VOTER.PARTICIPATION(electionId))
      .then((r) => r.data),
}

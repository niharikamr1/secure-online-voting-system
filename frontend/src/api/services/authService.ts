import apiClient from '@/api/axios'
import type { ApiResponse } from '@/types/api.types'
import { API } from '@/constants'

export interface LoginRequest {
  userType: 'ADMIN' | 'VOTER'
  username: string
  password: string
}

export interface LoginResponseData {
  token: string
  role: string
  expiresIn: number
}

export interface ActivateAccountRequest {
  voterId: string
  aadhaarNumber: string
  password: string
  confirmPassword: string
}

export const authService = {
  login: (data: LoginRequest): Promise<ApiResponse<LoginResponseData>> =>
    apiClient
      .post<ApiResponse<LoginResponseData>>(API.AUTH.LOGIN, data)
      .then((res) => res.data),

  logout: (): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.AUTH.LOGOUT)
      .then((res) => res.data),

  activateAccount: (data: ActivateAccountRequest): Promise<ApiResponse<null>> =>
    apiClient
      .post<ApiResponse<null>>(API.AUTH.ACTIVATE, data)
      .then((res) => res.data),
}

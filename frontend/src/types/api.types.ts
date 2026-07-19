/** Shape returned by every backend endpoint. */
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
  errorCode?: string
  timestamp?: string
}

/** Shape returned by the backend on validation or business-rule failures. */
export interface ErrorResponse {
  success: false
  message: string
  errorCode: string
  timestamp: string
}

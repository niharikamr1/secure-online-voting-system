/** Decode the payload section of a JWT without verifying the signature. */
export const decodeTokenPayload = (token: string): Record<string, unknown> | null => {
  try {
    const base64Url = token.split('.')[1]
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(base64)) as Record<string, unknown>
  } catch {
    return null
  }
}

/** Returns true if the JWT is expired or unparseable. Used in ProtectedRoute. */
export const isTokenExpired = (token: string): boolean => {
  const payload = decodeTokenPayload(token)
  if (!payload || typeof payload['exp'] !== 'number') return true
  return Date.now() >= payload['exp'] * 1000
}

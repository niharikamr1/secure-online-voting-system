/** Backend API endpoint paths — keep in sync with Spring Boot controllers. */
export const API = {
  AUTH: {
    LOGIN:    '/api/v1/auth/login',
    LOGOUT:   '/api/v1/auth/logout',
    ACTIVATE: '/api/v1/auth/activate-account',
  },
  ADMIN: {
    ELECTIONS:       '/api/v1/admin/elections',
    ELECTION_OPEN:   (id: number) => `/api/v1/admin/elections/${id}/open`,
    ELECTION_CLOSE:  (id: number) => `/api/v1/admin/elections/${id}/close`,
    VOTERS:          '/api/v1/admin/voters',
    CANDIDATES:      '/api/v1/admin/candidates',
    CONSTITUENCIES:  '/api/v1/admin/constituencies',
    RESULTS_PUBLISH: (id: number) => `/api/v1/admin/results/publish/${id}`,
    AUDIT_LOGS:      '/api/v1/admin/audit-logs',
  },
  VOTER: {
    PROFILE:       '/api/v1/voter/profile',
    ELECTIONS:     '/api/v1/voter/elections',
    PARTICIPATION: (electionId: number) => `/api/v1/voter/participation/${electionId}`,
  },
  VOTES:      '/api/v1/votes',
  CANDIDATES: (electionId: number) => `/api/v1/candidates/${electionId}`,
  RESULTS:    (electionId: number) => `/api/v1/results/${electionId}`,
} as const

/** Client-side route paths — keep in sync with AppRouter. */
export const ROUTES = {
  HOME:     '/',
  LOGIN:    '/login',
  ACTIVATE: '/activate',
  ADMIN: {
    DASHBOARD:      '/admin/dashboard',
    ELECTIONS:      '/admin/elections',
    CONSTITUENCIES: '/admin/constituencies',
    CANDIDATES:     '/admin/candidates',
    VOTERS:         '/admin/voters',
    RESULTS:        '/admin/results',
    AUDIT_LOGS:     '/admin/audit-logs',
    REPORTS:        '/admin/reports',
  },
  VOTER: {
    DASHBOARD:    '/voter/dashboard',
    PROFILE:      '/voter/profile',
    VOTE:         '/voter/vote',
    RESULTS_LIST: '/voter/results',
    RESULTS:      (electionId: number) => `/voter/results/${electionId}`,
  },
} as const

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './ProtectedRoute'
import GuestRoute from './GuestRoute'
import PublicLayout from '@/layouts/PublicLayout'
import AdminLayout from '@/layouts/AdminLayout'
import VoterLayout from '@/layouts/VoterLayout'

// ── Public pages (shells — implemented in Phase 2) ────────────────────────────
import LandingPage from '@/pages/public/LandingPage'
import LoginPage from '@/pages/public/LoginPage'
import ActivateAccountPage from '@/pages/public/ActivateAccountPage'

// ── Admin pages (shells — implemented in Phase 2) ─────────────────────────────
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage'
import ElectionManagementPage from '@/pages/admin/ElectionManagementPage'
import ConstituencyManagementPage from '@/pages/admin/ConstituencyManagementPage'
import CandidateManagementPage from '@/pages/admin/CandidateManagementPage'
import VoterManagementPage from '@/pages/admin/VoterManagementPage'
import ResultPublicationPage from '@/pages/admin/ResultPublicationPage'
import AuditLogsPage from '@/pages/admin/AuditLogsPage'
import ReportsPage from '@/pages/admin/ReportsPage'

// ── Voter pages (shells — implemented in Phase 2) ─────────────────────────────
import VoterDashboardPage from '@/pages/voter/VoterDashboardPage'
import VoterProfilePage from '@/pages/voter/VoterProfilePage'
import CastVotePage from '@/pages/voter/CastVotePage'
import ElectionResultsPage from '@/pages/voter/ElectionResultsPage'
import PublishedResultsPage from '@/pages/voter/PublishedResultsPage'

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ── Public ────────────────────────────────────────────────────── */}
        <Route element={<GuestRoute />}>
          {/* Landing page has its own navbar/footer, so it sits outside PublicLayout */}
          <Route path="/" element={<LandingPage />} />
          <Route element={<PublicLayout />}>
            <Route path="/login"    element={<LoginPage />} />
            <Route path="/activate" element={<ActivateAccountPage />} />
          </Route>
        </Route>

        {/* ── Admin (ROLE_ADMIN) ─────────────────────────────────────────── */}
        <Route element={<ProtectedRoute requiredRole="ROLE_ADMIN" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard"      element={<AdminDashboardPage />} />
            <Route path="/admin/elections"      element={<ElectionManagementPage />} />
            <Route path="/admin/constituencies" element={<ConstituencyManagementPage />} />
            <Route path="/admin/candidates"     element={<CandidateManagementPage />} />
            <Route path="/admin/voters"         element={<VoterManagementPage />} />
            <Route path="/admin/results"        element={<ResultPublicationPage />} />
            <Route path="/admin/audit-logs"     element={<AuditLogsPage />} />
            <Route path="/admin/reports"        element={<ReportsPage />} />
          </Route>
        </Route>

        {/* ── Voter (ROLE_VOTER) ─────────────────────────────────────────── */}
        <Route element={<ProtectedRoute requiredRole="ROLE_VOTER" />}>
          <Route element={<VoterLayout />}>
            <Route path="/voter/dashboard"           element={<VoterDashboardPage />} />
            <Route path="/voter/profile"             element={<VoterProfilePage />} />
            <Route path="/voter/vote"                element={<CastVotePage />} />
            <Route path="/voter/results"             element={<PublishedResultsPage />} />
            <Route path="/voter/results/:electionId" element={<ElectionResultsPage />} />
          </Route>
        </Route>

        {/* ── Fallback ───────────────────────────────────────────────────── */}
        <Route path="*"  element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  )
}

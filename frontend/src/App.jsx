import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
  return (
    <Routes>

      {/* ── Public ─────────────────────────────────────────────────────── */}
      <Route path="/login"    element={<div>Login — coming soon</div>} />
      <Route path="/activate" element={<div>Activate Account — coming soon</div>} />

      {/* ── Voter (ROLE_VOTER) ─────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRole="ROLE_VOTER" />}>
        <Route path="/voter/dashboard"              element={<div>Voter Dashboard — coming soon</div>} />
        <Route path="/voter/profile"                element={<div>Voter Profile — coming soon</div>} />
        <Route path="/voter/vote"                   element={<div>Cast Vote — coming soon</div>} />
        <Route path="/voter/results/:electionId"    element={<div>Results — coming soon</div>} />
      </Route>

      {/* ── Admin (ROLE_ADMIN) ─────────────────────────────────────────── */}
      <Route element={<ProtectedRoute allowedRole="ROLE_ADMIN" />}>
        <Route path="/admin/dashboard"        element={<div>Admin Dashboard — coming soon</div>} />
        <Route path="/admin/elections"        element={<div>Election Management — coming soon</div>} />
        <Route path="/admin/constituencies"   element={<div>Constituency Management — coming soon</div>} />
        <Route path="/admin/candidates"       element={<div>Candidate Management — coming soon</div>} />
        <Route path="/admin/voters"           element={<div>Voter Management — coming soon</div>} />
        <Route path="/admin/results"          element={<div>Result Publication — coming soon</div>} />
        <Route path="/admin/audit-logs"       element={<div>Audit Logs — coming soon</div>} />
        <Route path="/admin/reports"          element={<div>Reports — coming soon</div>} />
      </Route>

      {/* ── Fallback ───────────────────────────────────────────────────── */}
      <Route path="/"  element={<Navigate to="/login" replace />} />
      <Route path="*"  element={<Navigate to="/login" replace />} />

    </Routes>
  )
}

export default App

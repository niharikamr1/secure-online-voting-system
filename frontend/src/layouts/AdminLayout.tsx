import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  BarChart2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShieldCheck,
  UserCheck,
  Users,
  Vote,
  X,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { useLogout } from '@/hooks/useLogout'
import useAuthStore from '@/store/authStore'
import { ROUTES } from '@/constants'

// ── Nav item definitions ──────────────────────────────────────────────────────

const NAV_ITEMS = [
  { label: 'Dashboard',           to: ROUTES.ADMIN.DASHBOARD,      icon: LayoutDashboard },
  { label: 'Election Management', to: ROUTES.ADMIN.ELECTIONS,       icon: Vote },
  { label: 'Constituencies',      to: ROUTES.ADMIN.CONSTITUENCIES,  icon: MapPin },
  { label: 'Candidates',          to: ROUTES.ADMIN.CANDIDATES,      icon: Users },
  { label: 'Voters',              to: ROUTES.ADMIN.VOTERS,          icon: UserCheck },
  { label: 'Publish Results',     to: ROUTES.ADMIN.RESULTS,         icon: BarChart2 },
  { label: 'Audit Logs',          to: ROUTES.ADMIN.AUDIT_LOGS,      icon: ClipboardList },
  { label: 'Reports',             to: ROUTES.ADMIN.REPORTS,         icon: FileBarChart },
] as const

// ── Sidebar ───────────────────────────────────────────────────────────────────

interface SidebarProps {
  open: boolean           // mobile overlay open
  collapsed: boolean      // desktop hidden
  onClose: () => void
}

function AdminSidebar({ open, collapsed, onClose }: SidebarProps) {
  const { pathname } = useLocation()
  const logout = useLogout()
  const user = useAuthStore((s) => s.user)

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col',
          'bg-gradient-to-b from-[#1a1748] to-[#3730a3]',
          'transition-transform duration-200 ease-in-out',
          open ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0',
        )}
        aria-label="Admin navigation"
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-white">Secure Election</p>
              <p className="text-xs text-indigo-300">Admin Portal</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-indigo-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" role="navigation">
          <ul className="space-y-0.5" role="list">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-indigo-200 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    <item.icon
                      className={cn('h-4 w-4 shrink-0', active ? 'text-white' : 'text-indigo-400')}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* User info + Logout */}
        <div className="border-t border-white/10 px-3 py-4">
          {user && (
            <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-xs font-medium text-indigo-300">Administrator</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-white">{user.username}</p>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 transition-colors duration-150 hover:bg-white/10 hover:text-red-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>
    </>
  )
}

// ── Header ────────────────────────────────────────────────────────────────────

interface HeaderProps {
  onMobileMenuOpen: () => void
  onToggleSidebar: () => void
  sidebarCollapsed: boolean
}

function AdminHeader({ onMobileMenuOpen, onToggleSidebar, sidebarCollapsed }: HeaderProps) {
  const { pathname } = useLocation()
  const currentPage = NAV_ITEMS.find((item) => item.to === pathname)?.label ?? 'Admin Panel'

  return (
    <header className="flex h-16 items-center gap-3 border-b border-gray-200 bg-white px-4">
      {/* Hamburger — mobile only */}
      <button
        type="button"
        onClick={onMobileMenuOpen}
        className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden"
        aria-label="Open navigation menu"
        aria-haspopup="true"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      {/* Desktop sidebar toggle */}
      <button
        type="button"
        onClick={onToggleSidebar}
        className="hidden rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:flex"
        aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
        title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
      >
        {sidebarCollapsed ? (
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        ) : (
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <h1 className="text-lg font-semibold text-gray-900">{currentPage}</h1>
    </header>
  )
}

// ── Layout root ───────────────────────────────────────────────────────────────

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)       // mobile overlay
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false) // desktop hide/show

  return (
    <div className="flex min-h-screen bg-[#eef2ff]">
      <AdminSidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Content — offset by sidebar width on desktop unless collapsed */}
      <div
        className={cn(
          'flex flex-1 flex-col transition-all duration-200 ease-in-out',
          sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-64',
        )}
      >
        <AdminHeader
          onMobileMenuOpen={() => setSidebarOpen(true)}
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

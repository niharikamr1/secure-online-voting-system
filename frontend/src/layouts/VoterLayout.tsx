import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Trophy,
  UserCircle,
  Vote,
  X,
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { useLogout } from '@/hooks/useLogout'
import useAuthStore from '@/store/authStore'
import { ROUTES } from '@/constants'

// ── Nav items ─────────────────────────────────────────────────────────────────
// activeFor drives the highlight independently of `to`, preventing two items
// from lighting up when they share the same destination.

const NAV_ITEMS = [
  { label: 'Dashboard',         to: ROUTES.VOTER.DASHBOARD, icon: LayoutDashboard, activeFor: ROUTES.VOTER.DASHBOARD },
  { label: 'Cast Your Vote',    to: ROUTES.VOTER.VOTE,      icon: Vote,            activeFor: ROUTES.VOTER.VOTE      },
  { label: 'My Profile',        to: ROUTES.VOTER.PROFILE,   icon: UserCircle,      activeFor: ROUTES.VOTER.PROFILE   },
  { label: 'Published Results', to: ROUTES.VOTER.RESULTS_LIST, icon: Trophy,        activeFor: ROUTES.VOTER.RESULTS_LIST },
] as const

// ── Sidebar ───────────────────────────────────────────────────────────────────

interface SidebarProps {
  open: boolean
  collapsed: boolean
  onClose: () => void
}

function VoterSidebar({ open, collapsed, onClose }: SidebarProps) {
  const { pathname } = useLocation()
  const logout = useLogout()

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-[#1a1748]',
          'bg-gradient-to-b from-[#1a1748] to-[#3730a3]',
          'transition-transform duration-200 ease-in-out',
          open ? 'translate-x-0' : '-translate-x-full',
          collapsed ? 'lg:-translate-x-full' : 'lg:translate-x-0',
        )}
        aria-label="Voter navigation"
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight text-white">Secure Election</p>
              <p className="text-xs text-indigo-300">Voting System</p>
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
              const active = pathname === item.activeFor || pathname.startsWith(item.activeFor + '/')
              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    onClick={onClose}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                      active
                        ? 'bg-white/10 text-white'
                        : 'text-indigo-200 hover:bg-white/8 hover:text-white',
                    )}
                  >
                    <item.icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-white' : 'text-indigo-400',
                      )}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* "Your vote is your voice" brand card */}
        <div className="mx-3 mb-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
          <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/30">
            <ShieldCheck className="h-4 w-4 text-indigo-300" aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold leading-snug text-white">
            Your vote is your voice.
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-indigo-300">
            We ensure privacy, integrity and transparency.
          </p>
        </div>

        {/* Logout + footer */}
        <div className="shrink-0 border-t border-white/10 px-3 pb-4 pt-3">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-400 transition-colors duration-150 hover:bg-white/10 hover:text-red-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            Logout
          </button>
          <div className="mt-3 px-3">
            <p className="text-[10px] leading-snug text-indigo-400">Secure. Transparent. Trusted.</p>
            <p className="mt-0.5 text-[10px] text-indigo-500">© 2026 Secure Voting System</p>
          </div>
        </div>
      </aside>
    </>
  )
}

// ── User avatar dropdown ───────────────────────────────────────────────────────

function UserDropdown() {
  const user = useAuthStore((s) => s.user)
  const logout = useLogout()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const initial = (user?.username ?? 'V').charAt(0).toUpperCase()

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-white transition-colors hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        aria-label="Open user menu"
        aria-expanded={open}
        aria-haspopup="true"
      >
        {initial}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-52 rounded-xl border border-gray-200 bg-white py-2 shadow-lg"
          role="menu"
          aria-label="User menu"
        >
          {/* User info */}
          <div className="border-b border-gray-100 px-4 pb-3 pt-1">
            <p className="text-sm font-semibold text-gray-900">{user?.username ?? 'Voter'}</p>
            <p className="mt-0.5 text-xs text-gray-400">{user?.username ?? ''}</p>
          </div>

          {/* Menu items */}
          <div className="mt-1 px-1">
            <Link
              to={ROUTES.VOTER.PROFILE}
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:bg-gray-50"
              role="menuitem"
            >
              <UserCircle className="h-4 w-4 text-gray-400" aria-hidden="true" />
              My Profile
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                void logout()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-500 transition-colors hover:bg-red-50 focus:outline-none focus-visible:bg-red-50"
              role="menuitem"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Header ────────────────────────────────────────────────────────────────────

interface HeaderProps {
  onMobileMenuOpen: () => void
  onToggleSidebar: () => void
  sidebarCollapsed: boolean
}

function VoterHeader({ onMobileMenuOpen, onToggleSidebar, sidebarCollapsed }: HeaderProps) {
  const { pathname } = useLocation()
  const currentPage =
    NAV_ITEMS.find(
      (item) => pathname === item.activeFor || pathname.startsWith(item.activeFor + '/'),
    )?.label ?? 'Voter Portal'

  const todayStr = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4">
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
      >
        {sidebarCollapsed ? (
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        ) : (
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <h1 className="flex-1 text-lg font-semibold text-gray-900">{currentPage}</h1>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Date — hidden on very small screens */}
        <div className="hidden items-center gap-1.5 text-sm text-gray-500 sm:flex">
          <Calendar className="h-4 w-4 text-gray-400" aria-hidden="true" />
          <span>{todayStr}</span>
        </div>

        {/* Bell */}
        <button
          type="button"
          className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
        </button>

        <UserDropdown />
      </div>
    </header>
  )
}

// ── Layout root ───────────────────────────────────────────────────────────────

export default function VoterLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  return (
    <div className="flex min-h-screen bg-[#eef2ff]">
      <VoterSidebar
        open={sidebarOpen}
        collapsed={sidebarCollapsed}
        onClose={() => setSidebarOpen(false)}
      />

      <div
        className={cn(
          'flex flex-1 flex-col transition-all duration-200 ease-in-out',
          sidebarCollapsed ? 'lg:pl-0' : 'lg:pl-64',
        )}
      >
        <VoterHeader
          onMobileMenuOpen={() => setSidebarOpen(true)}
          onToggleSidebar={() => setSidebarCollapsed((c) => !c)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

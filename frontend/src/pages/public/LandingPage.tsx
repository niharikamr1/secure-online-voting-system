import { useState } from 'react'
import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import {
  Accessibility,
  ArrowDown,
  Check,
  ChevronDown,
  CircleCheck,
  Eye,
  House,
  Lock,
  MapPin,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { ROUTES } from '@/constants'
import { cn } from '@/utils/cn'
// Photo by Ketut Subiyanto (Pexels photo 4307697), free to use under the Pexels license.
import heroPhoto from '@/assets/hero-voter.jpg'

// ── Content (static) ──────────────────────────────────────────────────────────

const NAV_LINKS = [
  { id: 'why', label: 'Why use this system' },
  { id: 'who', label: 'Who it’s for' },
  { id: 'faq', label: 'FAQ' },
]

const HERO_BADGES: { icon: LucideIcon; label: string }[] = [
  { icon: UserCheck, label: 'Aadhaar-verified voters' },
  { icon: Lock, label: 'Secure login' },
  { icon: CircleCheck, label: 'One person, one vote' },
]

/** Sample data shown inside the phone mock-up only (illustration, not real data). */
const MOCK_CANDIDATES = [
  { letter: 'A', name: 'Rajesh Kumar', party: 'People’s Progress Party', selected: false },
  { letter: 'B', name: 'Anita Rao', party: 'United Citizens Front', selected: true },
  { letter: 'C', name: 'Meena Shetty', party: 'Green Future Alliance', selected: false },
]

const HOW_IT_WORKS = [
  { title: 'Activate your account', text: 'Enter your Voter ID and Aadhaar number, then set your own password.' },
  { title: 'Log in securely', text: 'Use your Voter ID and password to open your voter dashboard.' },
  { title: 'Cast your vote', text: 'Pick a candidate from your constituency and confirm. Done.' },
]

const VOTE_ATTEMPTS = [
  { label: 'Attempt 1', accepted: true },
  { label: 'Attempt 2', accepted: false },
  { label: 'Attempt 3', accepted: false },
  { label: 'Attempts 4–5', accepted: false },
]

const AUDIT_ROWS = [
  { action: 'LOGIN_SUCCESS', who: 'VOT••••01 · 10:02', danger: false },
  { action: 'VOTE_CAST', who: 'VOT••••01 · 10:04', danger: false },
  { action: 'ACCOUNT_LOCKED', who: 'VOT••••07 · 11:20', danger: true },
  { action: 'RESULTS_PUBLISHED', who: 'admin1 · 18:00', danger: false },
]

const AUDIENCE: { icon: LucideIcon; title: string; text: string; panel: string; tile: string }[] = [
  {
    icon: Users,
    title: 'Registered voters of Karnataka',
    text: 'Anyone on the voter list can activate their account and vote in their constituency.',
    panel: 'bg-indigo-50',
    tile: 'bg-indigo-600 shadow-indigo-600/30',
  },
  {
    icon: UserPlus,
    title: 'First-time voters',
    text: 'Simple, guided steps make your first vote quick and stress-free.',
    panel: 'bg-sky-100',
    tile: 'bg-sky-700 shadow-sky-700/30',
  },
  {
    icon: Accessibility,
    title: 'Senior citizens and persons with disabilities',
    text: 'Vote from home without queues or travel to a polling booth.',
    panel: 'bg-amber-100',
    tile: 'bg-amber-700 shadow-amber-700/30',
  },
  {
    icon: House,
    title: 'Citizens living away from home',
    text: 'Studying or working in another city? Vote for your home constituency online.',
    panel: 'bg-emerald-100',
    tile: 'bg-emerald-700 shadow-emerald-700/30',
  },
]

const FAQS: { q: string; a: string }[] = [
  {
    q: 'Who can vote using this system?',
    a: 'Any voter who has been registered by the election admin can activate an account and vote in their own constituency.',
  },
  {
    q: 'How do I activate my account?',
    a: 'Click “Activate your account”, enter your Voter ID and Aadhaar number, and set your own password. If the details match the admin’s records, your account is ready.',
  },
  {
    q: 'What do I need to log in?',
    a: 'Your Voter ID and the password you set while activating your account.',
  },
  {
    q: 'Can I vote more than once?',
    a: 'No. You can vote only once in each election. Any second attempt is blocked, even if it is made from another device at the same moment.',
  },
  {
    q: 'Is my vote secret?',
    a: 'Yes. Your vote is stored without your name or Voter ID. The system records only that you have voted, never whom you voted for.',
  },
  {
    q: 'Is my Aadhaar number safe?',
    a: 'Your Aadhaar number is never stored as plain text. Only a secure hash is saved, which is used to verify you.',
  },
  {
    q: 'Which candidates will I see?',
    a: 'Only the candidates standing in your own constituency, just like a real election.',
  },
  {
    q: 'What happens if I enter the wrong password many times?',
    a: 'After 5 wrong attempts your account is locked for 15 minutes to protect it. It unlocks automatically, and then you can log in with the correct password.',
  },
  {
    q: 'When can I see the results?',
    a: 'After the election closes and the admin publishes the results. They then appear in the Published Results section of your dashboard.',
  },
  {
    q: 'Can I change my vote after submitting it?',
    a: 'No. Once you confirm, your vote is final, so check your choice carefully before confirming.',
  },
]

// ── Shared styles / helpers ───────────────────────────────────────────────────

const CONTAINER = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8'

const FOCUS_RING =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2'

const EYEBROW = 'text-sm font-semibold uppercase tracking-[0.12em] text-indigo-700'

const BTN_PRIMARY = cn(
  'inline-flex items-center justify-center rounded-lg bg-indigo-600 px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-indigo-700',
  FOCUS_RING,
)

const BTN_OUTLINE = cn(
  'inline-flex items-center justify-center rounded-lg bg-white px-7 py-3 text-base font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-50',
  FOCUS_RING,
)

function scrollToSection(e: MouseEvent<HTMLAnchorElement>, id: string) {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function IconTile({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50', className)}>
      <Icon className="h-6 w-6 text-indigo-600" aria-hidden="true" />
    </div>
  )
}

// ── Hero visual: photo + phone mock-up + floating cards (decorative) ─────────

function HeroVisual() {
  return (
    <div className="relative mx-auto h-[540px] w-full max-w-[570px]">
      {/* Photo panel */}
      <div className="absolute right-0 top-0 h-[510px] w-[82%] overflow-hidden rounded-3xl bg-indigo-200 shadow-xl shadow-indigo-200/60">
        <img
          src={heroPhoto}
          alt="A voter smiling while using her phone at home"
          className="h-full w-full object-cover object-[65%_70%]"
          loading="eager"
        />
        <div className="absolute inset-0 bg-indigo-900/10" aria-hidden="true" />
      </div>

      <div aria-hidden="true">
        {/* "Vote recorded" card */}
        <div className="absolute right-5 top-10 hidden items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg sm:flex">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
            <Check className="h-5 w-5 text-emerald-600" strokeWidth={3} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">Vote recorded</span>
            <span className="block text-xs text-slate-600">Counted once, kept secret.</span>
          </span>
        </div>

        {/* "Voter verified" chip */}
        <div className="absolute bottom-20 right-9 hidden items-center gap-3 rounded-full bg-white py-2 pl-2 pr-5 shadow-lg sm:flex">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600">
            <UserCheck className="h-4 w-4 text-white" />
          </span>
          <span className="text-sm font-medium text-slate-900">Voter verified · VOT••••01</span>
        </div>

        {/* Phone mock-up */}
        <div className="absolute left-0 top-[60px] w-[220px] rounded-[2.5rem] bg-slate-900 p-2.5 shadow-2xl shadow-slate-900/30 sm:w-[250px]">
          <div className="overflow-hidden rounded-[2rem] bg-white">
            <div className="bg-indigo-600 px-5 pb-5 pt-8 text-white">
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-indigo-100">
                Cast your vote
              </p>
              <p className="mt-1 text-base font-semibold">General Election 2026</p>
              <p className="mt-1 text-[11px] text-indigo-100">Constituency: North Bangalore</p>
            </div>

            <div className="space-y-2 p-3">
              {MOCK_CANDIDATES.map((c) => (
                <div
                  key={c.letter}
                  className={cn(
                    'flex items-center gap-3 rounded-xl p-2.5 ring-1',
                    c.selected ? 'ring-2 ring-indigo-600' : 'ring-slate-200',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                      c.selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700',
                    )}
                  >
                    {c.letter}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-900">{c.name}</span>
                    <span className="block truncate text-[10px] text-slate-500">{c.party}</span>
                  </span>
                  <span
                    className={cn(
                      'flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2',
                      c.selected ? 'border-indigo-600' : 'border-slate-300',
                    )}
                  >
                    {c.selected && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
                  </span>
                </div>
              ))}

              <p className="px-2 pt-1 text-center text-[10px] leading-snug text-slate-500">
                You can vote only once. Check your choice before confirming.
              </p>
              <div className="pt-6">
                <div className="rounded-xl bg-indigo-600 py-2.5 text-center text-xs font-semibold text-white">
                  Confirm vote
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  return (
    <div className="flex min-h-screen flex-col bg-white">

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <nav className={cn(CONTAINER, 'flex h-[68px] items-center justify-between')}>
          <Link to={ROUTES.HOME} className={cn('flex items-center gap-2.5 rounded-lg', FOCUS_RING)}>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
              <ShieldCheck className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <span className="text-base font-bold text-slate-900 sm:text-lg">
              Secure Online Voting System
            </span>
          </Link>

          <div className="flex items-center gap-8">
            <ul className="hidden items-center gap-8 md:flex">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(e) => scrollToSection(e, link.id)}
                    className="text-sm text-slate-600 transition-colors hover:text-indigo-600"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <Link
              to={ROUTES.LOGIN}
              className={cn(
                'rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700',
                FOCUS_RING,
              )}
            >
              Login
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <section className="bg-indigo-50/80 pb-36 pt-16 lg:pb-40 lg:pt-20">
          <div className={cn(CONTAINER, 'grid items-center gap-14 lg:grid-cols-2 lg:gap-16')}>
            <div>
              <span className="inline-block rounded-full bg-indigo-100 px-3.5 py-1.5 text-sm font-medium text-indigo-700">
                Online voting for registered voters
              </span>

              <h1 className="mt-7 text-5xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-6xl">
                Your Vote.{' '}
                <span className="block text-indigo-700">Secure. Secret.</span>{' '}
                <span className="block text-indigo-700">Simple.</span>
              </h1>

              <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-600">
                Activate your voter account once, log in, and cast your vote for your own
                constituency from anywhere, in just a few minutes.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to={ROUTES.LOGIN} className={BTN_PRIMARY}>Login</Link>
                <Link to={ROUTES.ACTIVATE} className={BTN_OUTLINE}>Activate your account</Link>
              </div>

              <ul className="mt-8 flex max-w-md flex-wrap gap-3">
                {HERO_BADGES.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200"
                  >
                    <Icon className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>

            <HeroVisual />
          </div>
        </section>

        {/* ── How it works (overlaps the hero) ──────────────────────────── */}
        <div className={cn(CONTAINER, 'relative z-10 -mt-20')}>
          <div className="rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/70 ring-1 ring-slate-100 sm:p-10">
            <h2 className="text-xl font-semibold text-slate-900">How it works</h2>
            <ol className="mt-6 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* ── Why use this system ───────────────────────────────────────── */}
        <section id="why" className="scroll-mt-[68px] bg-white pb-24 pt-24">
          <div className={CONTAINER}>
            <div className="gap-10 lg:flex lg:items-end lg:justify-between">
              <div className="max-w-xl">
                <p className={EYEBROW}>Why use this system</p>
                <h2 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                  Every vote genuine, counted once, and kept private.
                </h2>
              </div>
              <p className="mt-6 max-w-sm text-lg leading-relaxed text-slate-600 lg:mt-0">
                Security is built into each step, from activating your account to publishing the
                results.
              </p>
            </div>

            <div className="mt-14 grid gap-6 lg:grid-cols-3">

              {/* One person, one vote — wide dark card */}
              <div className="rounded-3xl bg-indigo-950 p-8 sm:p-10 lg:col-span-2">
                <div className="grid items-center gap-8 md:grid-cols-2">
                  <div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600">
                      <CircleCheck className="h-6 w-6 text-white" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 text-2xl font-semibold text-white">One person, one vote</h3>
                    <p className="mt-3 text-base leading-relaxed text-indigo-100/90">
                      Once you have voted in an election, the system blocks any second attempt, even
                      if several are made at the same moment.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-indigo-900 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-indigo-200">
                      5 attempts at the same moment
                    </p>
                    <ul className="mt-3 space-y-2">
                      {VOTE_ATTEMPTS.map((a) => (
                        <li
                          key={a.label}
                          className={cn(
                            'flex items-center justify-between rounded-lg px-4 py-2.5 text-sm',
                            a.accepted ? 'bg-white text-slate-900' : 'bg-indigo-800 text-white',
                          )}
                        >
                          <span>{a.label}</span>
                          {a.accepted ? (
                            <span className="font-semibold text-green-700">✓ Accepted</span>
                          ) : (
                            <span className="font-semibold text-amber-200">Blocked: already voted</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Verified voters only */}
              <div className="rounded-3xl bg-indigo-50 p-8 sm:p-10">
                <IconTile icon={UserCheck} className="bg-white" />
                <h3 className="mt-5 text-xl font-semibold text-slate-900">Verified voters only</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Only voters registered by the election admin can activate an account, and each one
                  is checked against their Aadhaar number.
                </p>
                <div className="mt-5 rounded-xl bg-white px-4 py-3 font-mono text-xs text-slate-700">
                  <p>XXXX XXXX 9012</p>
                  <p className="my-1 flex items-center gap-1 font-sans font-medium text-indigo-600">
                    <ArrowDown className="h-3 w-3" aria-hidden="true" /> stored only as a hash
                  </p>
                  <p>8fb35f18ebf2b5a6…</p>
                </div>
              </div>

              {/* Your vote stays secret */}
              <div className="rounded-3xl bg-white p-8 ring-1 ring-slate-200 sm:p-10">
                <IconTile icon={Lock} />
                <h3 className="mt-5 text-xl font-semibold text-slate-900">Your vote stays secret</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Passwords and Aadhaar numbers are stored only as secure hashes, and results show
                  totals per candidate, never who voted for whom.
                </p>
              </div>

              {/* Vote for your own area */}
              <div className="rounded-3xl bg-white p-8 ring-1 ring-slate-200 sm:p-10">
                <IconTile icon={MapPin} />
                <h3 className="mt-5 text-xl font-semibold text-slate-900">Vote for your own area</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  You only see and can only vote for candidates standing in your own constituency.
                </p>
              </div>

              {/* Fast and accurate results */}
              <div className="rounded-3xl bg-white p-8 ring-1 ring-slate-200 sm:p-10">
                <IconTile icon={Zap} />
                <h3 className="mt-5 text-xl font-semibold text-slate-900">Fast and accurate results</h3>
                <p className="mt-3 text-base leading-relaxed text-slate-600">
                  Votes are counted automatically when the election closes, so there is no manual
                  counting and no counting errors.
                </p>
                <div className="mt-5 space-y-2" aria-hidden="true">
                  <div className="h-2 w-[73%] rounded-full bg-indigo-600" />
                  <div className="h-2 w-[52%] rounded-full bg-indigo-400" />
                  <div className="h-2 w-[30%] rounded-full bg-indigo-200" />
                </div>
              </div>

              {/* Fully transparent — full-width card */}
              <div className="rounded-3xl bg-slate-50 p-8 ring-1 ring-slate-200 sm:p-10 lg:col-span-3">
                <div className="grid items-center gap-8 md:grid-cols-2">
                  <div>
                    <IconTile icon={Eye} />
                    <h3 className="mt-5 text-xl font-semibold text-slate-900">Fully transparent</h3>
                    <p className="mt-3 max-w-md text-base leading-relaxed text-slate-600">
                      Every important action is recorded in an audit log, and published results are
                      open for every voter to see.
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                    <p className="bg-slate-100 px-6 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">
                      Audit log
                    </p>
                    <ul>
                      {AUDIT_ROWS.map((row) => (
                        <li
                          key={row.action}
                          className="flex items-center justify-between gap-4 border-t border-slate-200 px-6 py-3 text-sm"
                        >
                          <span className={cn('font-mono', row.danger ? 'text-red-700' : 'text-indigo-700')}>
                            {row.action}
                          </span>
                          <span className="text-slate-600">{row.who}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Who it's for ──────────────────────────────────────────────── */}
        <section id="who" className="scroll-mt-[68px] border-y border-slate-200 bg-slate-50 py-24">
          <div className={CONTAINER}>
            <div className="mx-auto max-w-3xl text-center">
              <p className={EYEBROW}>Who it’s for</p>
              <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Voting made easier for everyone
              </h2>
              <p className="mt-4 text-lg text-slate-600">
                Designed for every voter on the list, wherever they are.
              </p>
            </div>

            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {AUDIENCE.map(({ icon: Icon, title, text, panel, tile }) => (
                <div key={title} className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
                  <div className={cn('flex h-36 items-center justify-center', panel)}>
                    <div className={cn('flex h-[76px] w-[76px] items-center justify-center rounded-2xl shadow-lg', tile)}>
                      <Icon className="h-9 w-9 text-white" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="p-7">
                    <h3 className="text-xl font-semibold leading-snug text-slate-900">{title}</h3>
                    <p className="mt-2 text-base leading-relaxed text-slate-600">{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FAQ ───────────────────────────────────────────────────────── */}
        <section id="faq" className="scroll-mt-[68px] bg-white py-24">
          <div className={cn(CONTAINER, 'grid gap-12 lg:grid-cols-[420px_minmax(0,1fr)] lg:gap-14')}>
            <div>
              <p className={EYEBROW}>FAQ</p>
              <h2 className="mt-3 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Frequently asked questions
              </h2>
              <p className="mt-5 text-lg text-slate-600">Click a question to see the answer.</p>

              <div className="mt-8 rounded-3xl bg-indigo-50 p-7">
                <h3 className="text-lg font-semibold text-slate-900">Not sure if you’re registered?</h3>
                <p className="mt-2 text-base leading-relaxed text-slate-600">
                  Try activating your account with your Voter ID and Aadhaar number. If it isn’t
                  found, contact your election admin.
                </p>
                <Link to={ROUTES.ACTIVATE} className={cn(BTN_PRIMARY, 'mt-5 px-5 py-2.5')}>
                  Activate your account
                </Link>
              </div>
            </div>

            <div className="space-y-4">
              {FAQS.map((item, i) => {
                const isOpen = openFaq === i
                return (
                  <div key={item.q} className="rounded-2xl bg-white ring-1 ring-slate-200">
                    <h3>
                      <button
                        type="button"
                        id={`faq-q-${i}`}
                        aria-expanded={isOpen}
                        aria-controls={`faq-a-${i}`}
                        onClick={() => setOpenFaq(isOpen ? null : i)}
                        className="flex w-full items-center justify-between gap-4 rounded-2xl px-6 py-5 text-left
                          text-base font-semibold text-slate-900 transition-colors hover:text-indigo-700
                          focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-8 sm:text-lg"
                      >
                        {item.q}
                        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-50">
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 text-indigo-700 transition-transform duration-200',
                              isOpen && 'rotate-180',
                            )}
                            aria-hidden="true"
                          />
                        </span>
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={`faq-a-${i}`}
                        role="region"
                        aria-labelledby={`faq-q-${i}`}
                        className="px-6 pb-6 text-base leading-relaxed text-slate-600 sm:px-8"
                      >
                        {item.a}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* ── Call to action ────────────────────────────────────────────── */}
        <section className="pb-20">
          <div className="mx-auto w-full max-w-[84rem] px-4 sm:px-6">
            <div className="flex flex-col gap-8 rounded-3xl bg-indigo-600 px-8 py-12 sm:px-12 lg:flex-row lg:items-center lg:justify-between lg:px-16 lg:py-16">
              <div>
                <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Ready to cast your vote?
                </h2>
                <p className="mt-3 text-lg text-indigo-100">
                  Activate your account once, then vote in just a few minutes.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  to={ROUTES.ACTIVATE}
                  className="inline-flex items-center justify-center rounded-lg bg-white px-7 py-3 text-base font-semibold text-indigo-700 transition-colors hover:bg-indigo-50
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-600"
                >
                  Activate your account
                </Link>
                <Link
                  to={ROUTES.LOGIN}
                  className="inline-flex items-center justify-center rounded-lg px-7 py-3 text-base font-semibold text-white ring-1 ring-inset ring-white/70 transition-colors hover:bg-white/10
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Login
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 py-8 text-center text-sm text-slate-300">
        © 2026 Secure Online Voting System. All rights reserved.
      </footer>
    </div>
  )
}

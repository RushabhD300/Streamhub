import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  Home,
  Users,
  ListVideo,
  History,
  ThumbsUp,
  LayoutDashboard,
  Settings,
  UserSquare2,
  Search,
  Plus,
  Menu,
  Moon,
  Sun,
  LogOut,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useUI } from '../context/UIContext'
import { Avatar, Button, Logo, cx } from './ui'
import UploadModal from './UploadModal'
import { titleCase } from '../lib/format'

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: Users },
  { to: '/library', label: 'Playlists', icon: ListVideo },
  { to: '/history', label: 'History', icon: History },
  { to: '/liked', label: 'Liked videos', icon: ThumbsUp },
]

function SearchBox({ autoFocus, onDone }) {
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const navigate = useNavigate()
  const ref = useRef(null)

  // ⌘K / Ctrl+K or "/" focuses search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      const typing = /input|textarea/i.test(document.activeElement?.tagName)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        ref.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        if (!q.trim()) return
        navigate(`/search?q=${encodeURIComponent(q.trim())}`)
        ref.current?.blur()
        onDone?.()
      }}
      className="group relative w-full"
    >
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        ref={ref}
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search videos, creators…"
        className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-16 text-sm outline-none transition placeholder:text-muted focus:border-accent focus:ring-4 focus:ring-accent-soft"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line px-1.5 py-0.5 text-[10px] font-semibold text-muted sm:block">
        ⌘K
      </kbd>
    </form>
  )
}

function UserMenu() {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useUI()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-raised'
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="rounded-full" aria-label="Account menu">
        <Avatar src={user?.avatar} name={user?.fullName} size={36} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-64 animate-pop rounded-2xl border border-line bg-surface p-2 shadow-2xl shadow-black/40">
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar src={user?.avatar} name={user?.fullName} size={40} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{titleCase(user?.fullName)}</p>
              <p className="truncate text-xs text-muted">@{user?.username}</p>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link to={`/c/${user?.username}`} onClick={() => setOpen(false)} className={item}>
            <UserSquare2 className="size-4 text-muted" /> Your channel
          </Link>
          <Link to="/studio" onClick={() => setOpen(false)} className={item}>
            <LayoutDashboard className="size-4 text-muted" /> Creator studio
          </Link>
          <Link to="/settings" onClick={() => setOpen(false)} className={item}>
            <Settings className="size-4 text-muted" /> Settings
          </Link>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className={item}>
            {theme === 'dark' ? <Sun className="size-4 text-muted" /> : <Moon className="size-4 text-muted" />}
            {theme === 'dark' ? 'Light' : 'Dark'} theme
          </button>
          <div className="my-1 h-px bg-line" />
          <button
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
            className={cx(item, 'text-danger')}
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

function SideLink({ to, label, icon: Icon, end, collapsed }) {
  return (
    <NavLink
      to={to}
      end={end}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cx(
          'group relative flex items-center gap-3.5 rounded-xl text-sm font-medium transition',
          collapsed ? 'h-12 flex-col justify-center gap-1 px-0 text-[10px]' : 'h-10 px-3',
          isActive ? 'bg-accent-soft text-fg' : 'text-muted hover:bg-raised hover:text-fg',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && !collapsed && <span className="brand-gradient absolute -left-3 h-5 w-1 rounded-r-full" />}
          <Icon className={cx('size-[18px] shrink-0', isActive && 'text-accent')} strokeWidth={isActive ? 2.4 : 2} />
          <span className={cx(collapsed && 'sr-only')}>{label}</span>
        </>
      )}
    </NavLink>
  )
}

function Sidebar({ collapsed }) {
  const { user } = useAuth()
  const studio = [
    { to: `/c/${user?.username}`, label: 'Your channel', icon: UserSquare2 },
    { to: '/studio', label: 'Studio', icon: LayoutDashboard },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]
  return (
    <aside
      className={cx(
        'fixed bottom-0 left-0 top-16 z-20 hidden flex-col overflow-y-auto border-r border-line bg-bg px-3 py-4 transition-[width] duration-200 md:flex',
        collapsed ? 'w-[76px]' : 'w-60',
      )}
    >
      <nav className="space-y-1">
        {NAV.map((n) => (
          <SideLink key={n.to} {...n} collapsed={collapsed} />
        ))}
      </nav>
      <div className="my-4 h-px bg-line" />
      {!collapsed && <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Create</p>}
      <nav className="space-y-1">
        {studio.map((n) => (
          <SideLink key={n.to} {...n} collapsed={collapsed} />
        ))}
      </nav>
      {!collapsed && (
        <div className="mt-auto space-y-3 pt-6">
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-4">
            <div className="brand-gradient absolute -right-8 -top-8 size-24 rounded-full opacity-30 blur-2xl" />
            <p className="font-display text-sm font-semibold">Share something new</p>
            <p className="mt-1 text-xs leading-5 text-muted">Upload a video or post an update to your followers.</p>
          </div>
          <div className="flex gap-3 px-1 text-[11px] text-muted">
            <Link to="/privacy" className="hover:text-fg">Privacy</Link>
            <Link to="/terms" className="hover:text-fg">Terms</Link>
            <span>© {new Date().getFullYear()} Streamhub</span>
          </div>
        </div>
      )}
    </aside>
  )
}

function MobileNav() {
  const { user } = useAuth()
  const { openUpload } = useUI()
  const link = ({ isActive }) =>
    cx('flex flex-1 flex-col items-center gap-1 py-2 text-[10px] font-semibold', isActive ? 'text-accent' : 'text-muted')
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center border-t border-line bg-bg/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <NavLink to="/" end className={link}><Home className="size-5" />Home</NavLink>
      <NavLink to="/subscriptions" className={link}><Users className="size-5" />Following</NavLink>
      <button onClick={openUpload} className="flex flex-1 justify-center" aria-label="Upload">
        <span className="brand-gradient grid size-11 place-items-center rounded-2xl text-accent-fg shadow-lg shadow-accent/30">
          <Plus className="size-5" strokeWidth={2.6} />
        </span>
      </button>
      <NavLink to="/library" className={link}><ListVideo className="size-5" />Library</NavLink>
      <NavLink to={`/c/${user?.username}`} className={link}><UserSquare2 className="size-5" />You</NavLink>
    </nav>
  )
}

export default function AppShell() {
  const { railCollapsed, toggleRail, openUpload, uploadOpen, closeUpload } = useUI()
  const [mobileSearch, setMobileSearch] = useState(false)
  const { pathname } = useLocation()
  // The watch page benefits from more room: collapse the rail there.
  const collapsed = railCollapsed || pathname.startsWith('/watch')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-full">
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-xl">
        {mobileSearch ? (
          <>
            <button onClick={() => setMobileSearch(false)} className="rounded-lg p-2 text-muted" aria-label="Close search">
              <X className="size-5" />
            </button>
            <SearchBox autoFocus onDone={() => setMobileSearch(false)} />
          </>
        ) : (
          <>
            <button
              onClick={toggleRail}
              className="hidden rounded-xl p-2 text-muted hover:bg-raised hover:text-fg md:block"
              aria-label="Toggle sidebar"
            >
              <Menu className="size-5" />
            </button>
            <Logo />
            <div className="mx-auto hidden w-full max-w-xl md:block">
              <SearchBox />
            </div>
            <div className="ml-auto flex items-center gap-2 md:ml-0">
              <button onClick={() => setMobileSearch(true)} className="rounded-xl p-2 text-muted md:hidden" aria-label="Search">
                <Search className="size-5" />
              </button>
              <Button onClick={openUpload} size="md" className="hidden sm:inline-flex">
                <Plus className="size-4" strokeWidth={2.6} /> Upload
              </Button>
              <UserMenu />
            </div>
          </>
        )}
      </header>

      <Sidebar collapsed={collapsed} />

      <main
        className={cx(
          'pb-24 pt-16 transition-[padding] duration-200 md:pb-10',
          collapsed ? 'md:pl-[76px]' : 'md:pl-60',
        )}
      >
        <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <MobileNav />
      <UploadModal open={uploadOpen} onClose={closeUpload} />
    </div>
  )
}

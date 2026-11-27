import {
  BarChart3,
  Car,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ReceiptText,
  Route,
  Settings,
  Wallet,
  Wrench,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { cn, initials } from '../lib/format'
import { Button, Logo } from './ui'
import { Modal } from './Modal'

const primaryNav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/trips', label: 'Trips', icon: Route },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
]

const garageNav = [
  { to: '/vehicles', label: 'Vehicles', icon: Car },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/documents', label: 'Documents', icon: FileText },
]

const businessNav = [
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function NavItem({
  to,
  label,
  icon: Icon,
  end,
  onClick,
}: {
  to: string
  label: string
  icon: typeof LayoutDashboard
  end?: boolean
  onClick?: () => void
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition',
          isActive
            ? 'bg-white/10 text-white'
            : 'text-white/55 hover:bg-white/[0.06] hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={17}
            className={cn(
              'shrink-0 transition',
              isActive ? 'text-[#7fd6bd]' : 'text-white/40 group-hover:text-white/70',
            )}
          />
          <span>{label}</span>
          {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#7fd6bd]" />}
        </>
      )}
    </NavLink>
  )
}

function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col bg-[#12201c] px-4 py-5 md:flex">
      <div className="px-2">
        <Logo light />
      </div>

      <div className="mt-6 grid gap-2">
        <Button
          className="w-full bg-[#7fd6bd] text-[#0d2a22] hover:bg-[#9ae3ce]"
          icon={Plus}
          onClick={() => navigate('/trips?new=1')}
        >
          New trip
        </Button>
        <Button
          variant="ghost"
          className="w-full text-white/55 hover:bg-white/[0.06] hover:text-white"
          icon={Wallet}
          onClick={() => navigate('/expenses?new=1')}
        >
          Log expense
        </Button>
      </div>

      <nav className="mt-6 flex-1 space-y-5 overflow-y-auto">
        <div>
          <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-white/25">
            Overview
          </p>
          <div className="space-y-0.5">
            {primaryNav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-white/25">
            Garage
          </p>
          <div className="space-y-0.5">
            {garageNav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.2em] text-white/25">
            Business
          </p>
          <div className="space-y-0.5">
            {businessNav.map((item) => (
              <NavItem key={item.to} {...item} />
            ))}
          </div>
        </div>
      </nav>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#7fd6bd]/15 text-[11px] font-bold text-[#9ae3ce]">
            {initials(user?.name ?? 'Driver')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[10px] text-white/40">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="grid h-8 w-8 place-items-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
  )
}

function MobileHeader({ onMenu }: { onMenu: () => void }) {
  const navigate = useNavigate()
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/80 bg-paper/90 px-4 py-3 backdrop-blur md:hidden">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMenu}
          className="icon-btn -ml-1"
          aria-label="Open menu"
        >
          <Menu size={19} />
        </button>
        <Logo compact />
        <div className="ml-1">
          <p className="text-sm font-extrabold tracking-[-0.03em]">CabLedger</p>
          <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
            {today}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => navigate('/trips?new=1')}
        className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-sm"
        aria-label="New trip"
      >
        <Plus size={18} />
      </button>
    </header>
  )
}

function MobileNav({ onMore }: { onMore: () => void }) {
  const navigate = useNavigate()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-5 items-end px-2 py-2">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center gap-1 rounded-lg py-1.5 text-[9px] font-bold uppercase tracking-[0.08em]',
              isActive ? 'text-brand' : 'text-ink-faint',
            )
          }
        >
          <LayoutDashboard size={19} />
          Home
        </NavLink>
        <NavLink
          to="/trips"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center gap-1 rounded-lg py-1.5 text-[9px] font-bold uppercase tracking-[0.08em]',
              isActive ? 'text-brand' : 'text-ink-faint',
            )
          }
        >
          <Route size={19} />
          Trips
        </NavLink>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/trips?new=1')}
            className="-mt-6 grid h-12 w-12 place-items-center rounded-2xl bg-brand text-white shadow-[0_10px_24px_-8px_rgba(14,124,102,0.7)]"
            aria-label="Add trip"
          >
            <Plus size={23} />
          </button>
        </div>
        <NavLink
          to="/expenses"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center gap-1 rounded-lg py-1.5 text-[9px] font-bold uppercase tracking-[0.08em]',
              isActive ? 'text-brand' : 'text-ink-faint',
            )
          }
        >
          <ReceiptText size={19} />
          Expenses
        </NavLink>
        <button
          type="button"
          onClick={onMore}
          className="flex flex-col items-center gap-1 rounded-lg py-1.5 text-[9px] font-bold uppercase tracking-[0.08em] text-ink-faint"
        >
          <Menu size={19} />
          More
        </button>
      </div>
    </nav>
  )
}

function MobileMenu({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const { user, logout } = useAuth()
  return (
    <Modal open={open} onClose={onClose} title="Menu" size="sm">
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-2xl bg-paper p-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-dark">
            {initials(user?.name ?? 'Driver')}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-[11px] text-ink-faint">{user?.email}</p>
          </div>
        </div>
        {[
          { label: 'Garage', items: garageNav },
          { label: 'Business', items: businessNav },
        ].map((section) => (
          <div key={section.label}>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">
              {section.label}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-paper"
                >
                  <item.icon size={17} className="text-ink-faint" />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
        <Button variant="secondary" className="w-full" icon={LogOut} onClick={logout}>
          Sign out
        </Button>
      </div>
    </Modal>
  )
}

function QuickAdd({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  return (
    <Modal open={open} onClose={onClose} title="What are you adding?" size="sm">
      <div className="grid gap-3">
        <button
          type="button"
          onClick={() => {
            onClose()
            navigate('/trips?new=1')
          }}
          className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
            <Route size={20} />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">Log a trip</span>
            <span className="block text-xs text-ink-faint">
              Fare, distance, driver fee and payment
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose()
            navigate('/expenses?new=1')
          }}
          className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand"
        >
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-amber-soft text-[#a06c1d]">
            <ReceiptText size={20} />
          </span>
          <span>
            <span className="block text-sm font-bold text-ink">Add an expense</span>
            <span className="block text-xs text-ink-faint">
              Fuel, toll, parking, EMI or a repair
            </span>
          </span>
        </button>
      </div>
    </Modal>
  )
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-paper">
      <Sidebar />
      <MobileHeader onMenu={() => setMenuOpen(true)} />
      <main className="min-h-screen pb-28 md:ml-[252px] md:pb-0">
        <div className="mx-auto w-full max-w-[1240px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <Outlet />
        </div>
      </main>
      <MobileNav onMore={() => setMenuOpen(true)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </div>
  )
}

export { QuickAdd }

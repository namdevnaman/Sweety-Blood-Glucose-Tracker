import { CalendarDays, ChartColumn, LogOut } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { KenpathCredit, Wordmark } from '@/components/brand'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth'
import { cn } from '@/lib/utils'

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

const NAV_ITEMS = [
  { to: '/', label: 'Readings', icon: CalendarDays, end: true },
  { to: '/reports', label: 'Reports', icon: ChartColumn, end: false },
]

function SidebarLink({
  to,
  label,
  icon: Icon,
  end,
}: {
  to: string
  label: string
  icon: typeof CalendarDays
  end?: boolean
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition-colors duration-150',
          isActive
            ? 'bg-card text-primary shadow-[0_1px_2px_rgba(23,26,22,0.06)]'
            : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={cn('size-[18px] shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')}
            strokeWidth={1.8}
          />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  )
}

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) return null

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[256px_1fr]">
      <a
        href="#main"
        className="sr-only z-[70] rounded-lg bg-card px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-border bg-sidebar px-4 py-6 lg:flex">
        <div className="px-2">
          <Link to="/" aria-label="Sweety home">
            <Wordmark className="text-[27px]" />
          </Link>
        </div>

        <nav className="mt-9 flex flex-col gap-1" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <SidebarLink key={item.to} {...item} />
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-4">
          <div className="flex items-center gap-2.5 border-t border-border pt-4">
            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground"
            >
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
            >
              <LogOut strokeWidth={1.8} />
            </Button>
          </div>
          <KenpathCredit className="px-1" />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md lg:hidden">
          <div className="flex h-14 items-center justify-between px-5">
            <Link to="/" aria-label="Sweety home">
              <Wordmark className="text-[24px]" />
            </Link>
            <div className="flex items-center gap-1">
              <span className="max-w-[120px] truncate text-[12px] text-muted-foreground">
                {user.name}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleLogout}
                aria-label="Log out"
                title="Log out"
              >
                <LogOut strokeWidth={1.8} />
              </Button>
            </div>
          </div>
          <nav className="flex gap-1 px-3 pb-2" aria-label="Main">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex h-10 flex-1 items-center justify-center gap-2 rounded-lg text-[13px] font-medium transition-colors duration-150',
                    isActive
                      ? 'border border-border bg-card text-primary'
                      : 'text-muted-foreground hover:bg-card/60 hover:text-foreground',
                  )
                }
              >
                <Icon className="size-4" strokeWidth={1.8} />
                {label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main
          id="main"
          className="mx-auto w-full max-w-[1120px] flex-1 px-5 pt-7 pb-12 sm:px-8 lg:px-12 lg:pt-11"
        >
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-[1120px] px-5 pb-8 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-3 border-t border-border pt-5 text-[11px] leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-[62ch]">
              Readings are private to your account. The 70–140 mg/dl range is general guidance, not
              medical advice — follow the targets your clinician sets.
            </p>
            <KenpathCredit className="lg:hidden" />
          </div>
        </footer>
      </div>
    </div>
  )
}

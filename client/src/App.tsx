import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/app-shell'
import { Wordmark } from '@/components/brand'
import { Spinner } from '@/components/ui/feedback'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AuthPage } from '@/pages/auth-page'
import { JournalPage } from '@/pages/journal-page'
import { NotFoundPage } from '@/pages/not-found-page'

// Recharts is the heaviest dependency and only the reports screen uses it.
const ReportsPage = lazy(() =>
  import('@/pages/reports-page').then((module) => ({ default: module.ReportsPage })),
)

function LoadingScreen() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Wordmark className="text-[34px]" />
        <Spinner className="size-4 text-muted-foreground" />
        <span className="sr-only">Loading Sweety</span>
      </div>
    </div>
  )
}

function PageLoading({ label }: { label: string }) {
  return (
    <div className="grid min-h-[50svh] place-items-center">
      <p className="flex items-center gap-3 text-sm text-muted-foreground">
        <Spinner className="size-4" />
        {label}
      </p>
    </div>
  )
}

const PAGE_TITLES: Record<string, string> = {
  '/': 'Readings',
  '/reports': 'Reports',
  '/login': 'Sign in',
  '/register': 'Create account',
}

function RouteEffects() {
  const { pathname } = useLocation()

  useEffect(() => {
    document.title = `${PAGE_TITLES[pathname] ?? 'Page not found'} · Sweety`
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen />
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return children
}

function GuestOnlyRoute({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()

  if (status === 'loading') return <LoadingScreen />
  if (user) return <Navigate to="/" replace />

  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteEffects />
      <AuthProvider>
        <Routes>
          <Route
            path="/login"
            element={
              <GuestOnlyRoute>
                <AuthPage mode="login" />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <GuestOnlyRoute>
                <AuthPage mode="register" />
              </GuestOnlyRoute>
            }
          />
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route index element={<JournalPage />} />
            <Route
              path="reports"
              element={
                <Suspense fallback={<PageLoading label="Loading reports" />}>
                  <ReportsPage />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>

        <Toaster
          position="bottom-right"
          closeButton
          gap={10}
          offset={20}
          toastOptions={{ classNames: { toast: 'sweety-toast' } }}
        />
      </AuthProvider>
    </BrowserRouter>
  )
}

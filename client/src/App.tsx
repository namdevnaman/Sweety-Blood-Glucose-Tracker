import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AppShell } from '@/components/app-shell'
import { Wordmark } from '@/components/brand'
import { Spinner } from '@/components/ui/feedback'
import { AuthProvider, useAuth } from '@/lib/auth'
import { AuthPage } from '@/pages/auth-page'
import { JournalPage } from '@/pages/journal-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { ReportsPage } from '@/pages/reports-page'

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
            <Route path="reports" element={<ReportsPage />} />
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

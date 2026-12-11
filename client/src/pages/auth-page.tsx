import { useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { AuthTrace, KenpathCredit, Wordmark } from '@/components/brand'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label } from '@/components/ui/input'
import { Spinner } from '@/components/ui/feedback'
import { useAuth } from '@/lib/auth'
import type { AuthMode } from '@/lib/types'
import { cn } from '@/lib/utils'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = Partial<Record<'name' | 'email' | 'password', string>>

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isRegister = mode === 'register'
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState('')
  const [pending, setPending] = useState(false)

  const from = (() => {
    const state = location.state as { from?: string } | null
    return state?.from?.startsWith('/') ? state.from : '/'
  })()

  function validate() {
    const next: FieldErrors = {}

    if (isRegister) {
      if (!name.trim()) next.name = 'Please enter your name.'
      else if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.'
    }

    if (!email.trim()) next.email = 'Please enter your email address.'
    else if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Please enter a valid email address.'
    }

    if (!password) next.password = 'Please enter your password.'
    else if (isRegister && password.length < 8) {
      next.password = 'Password must be at least 8 characters.'
    }

    return next
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')

    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password)
        toast.success('Account created. Welcome to Sweety.')
      } else {
        await login(email.trim(), password)
        toast.success('Welcome back.')
      }
      navigate(from, { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setPending(false)
    }
  }

  function fillDemo() {
    setEmail('demo@sweety.app')
    setPassword('Sweety123!')
    setErrors({})
    setFormError('')
  }

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[1.02fr_0.98fr]">
      <aside className="relative isolate overflow-hidden bg-[#123E33] px-6 py-8 text-[#F8F3E7] sm:px-10 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:px-14 lg:py-14">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #F8F3E7 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-32 -z-10 size-[420px] rounded-full bg-[#D99236]/10 blur-3xl"
        />

        <div className="relative">
          <Link to="/" aria-label="Sweety home" className="inline-flex">
            <Wordmark inverted className="text-[31px]" />
          </Link>

          <h1 className="mt-8 max-w-[12ch] font-display text-[32px] leading-[1.04] font-medium tracking-[-0.03em] sm:mt-10 sm:text-[44px] lg:mt-16 lg:text-[52px]">
            A calmer way to keep track.
          </h1>
          <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-[#F8F3E7]/65 sm:mt-5 sm:text-[15px]">
            Four readings a day. Clear daily and monthly reports. A record you and your clinician
            can read at a glance.
          </p>
        </div>

        <div className="relative mt-8 hidden sm:block lg:mt-12">
          <AuthTrace />
        </div>

        <div className="relative mt-8 hidden items-center justify-between gap-4 lg:flex">
          <KenpathCredit inverted />
          <p className="text-[10px] tracking-[0.12em] text-[#F8F3E7]/35 uppercase">
            Private by default
          </p>
        </div>
      </aside>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:min-h-dvh lg:px-14">
        <div className="w-full max-w-[400px]">
          <div>
            <h2 className="text-[26px] leading-tight font-semibold tracking-[-0.025em] sm:text-[31px]">
              {isRegister ? 'Create your account' : 'Welcome back'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {isRegister
                ? 'Four readings a day, stored privately to your account.'
                : "Sign in to see today's readings and reports."}
            </p>
          </div>

          <form className="mt-7 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
            {formError ? <Alert variant="error">{formError}</Alert> : null}

            {isRegister ? (
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                />
                <FieldError id="name-error">{errors.name}</FieldError>
              </div>
            ) : null}

            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
              />
              <FieldError id="email-error">{errors.email}</FieldError>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isRegister ? (
                  <span className="text-[12px] text-muted-foreground">At least 8 characters</span>
                ) : null}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder={isRegister ? 'Choose a password' : 'Your password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute top-1/2 right-1 flex size-9 pointer-coarse:size-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" strokeWidth={1.8} />
                  ) : (
                    <Eye className="size-4" strokeWidth={1.8} />
                  )}
                </button>
              </div>
              <FieldError id="password-error">{errors.password}</FieldError>
            </div>

            <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
              {pending ? <Spinner /> : null}
              {pending
                ? isRegister
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRegister
                  ? 'Create account'
                  : 'Sign in'}
            </Button>
          </form>

          <p className="mt-5 text-center text-[13px] text-muted-foreground">
            {isRegister ? 'Already have an account? ' : 'New to Sweety? '}
            <Link
              to={isRegister ? '/login' : '/register'}
              className={cn('font-medium text-primary underline-offset-4 hover:underline')}
            >
              {isRegister ? 'Sign in' : 'Create an account'}
            </Link>
          </p>

          {!isRegister ? (
            <div className="mt-8 border-t border-border pt-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[13px] font-medium text-foreground">Exploring the demo?</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                    Sign in with the seeded demo patient.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={fillDemo}>
                  Use demo
                </Button>
              </div>
            </div>
          ) : null}

          <div className="mt-9 flex justify-center lg:hidden">
            <KenpathCredit />
          </div>
        </div>
      </section>
    </div>
  )
}

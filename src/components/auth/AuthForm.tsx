import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Sprout,
  UserRound,
} from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { getAuthErrorMessage } from '../../lib/auth-errors'
import { supabase } from '../../lib/supabase'

type AuthMode = 'login' | 'signup' | 'forgot-password' | 'reset-password'
type Feedback = { type: 'error' | 'success'; message: string }

const pageCopy: Record<AuthMode, { eyebrow: string; title: string; description: string }> = {
  login: {
    eyebrow: 'Welcome back',
    title: 'Find your way back.',
    description: 'Log in to return to your personal reflection space.',
  },
  signup: {
    eyebrow: 'A small beginning',
    title: 'Begin gently.',
    description: 'Create a private space to check in with yourself, one moment at a time.',
  },
  'forgot-password': {
    eyebrow: 'A fresh start',
    title: 'Reset your password.',
    description: 'Enter the email address on your account and we will request a password reset link.',
  },
  'reset-password': {
    eyebrow: 'A fresh start',
    title: 'Choose a new password.',
    description: 'Create a new password for your MENTRA account.',
  },
}

type FieldProps = {
  id: string
  label: string
  type: 'text' | 'email' | 'password'
  value: string
  placeholder: string
  autoComplete: string
  icon: typeof Mail
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
  trailing?: ReactNode
  maxLength?: number
  minLength?: number
}

function AuthField({
  id,
  label,
  type,
  value,
  placeholder,
  autoComplete,
  icon: Icon,
  onChange,
  disabled = false,
  trailing,
  maxLength,
  minLength,
}: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <Icon
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft/60"
        />
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={onChange}
          required
          disabled={disabled}
          maxLength={maxLength}
          minLength={minLength}
          className={`min-h-12 w-full rounded-xl border border-ink/10 bg-paper/70 py-3 pl-11 pr-12 text-sm text-ink outline-none transition focus:border-forest/50 focus:ring-4 focus:ring-forest/10 disabled:cursor-not-allowed disabled:opacity-60 ${
            trailing ? 'pr-12' : 'pr-4'
          }`}
        />
        {trailing}
      </div>
    </div>
  )
}

function VisibilityToggle({
  visible,
  onClick,
  label,
}: {
  visible: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
      className="absolute right-3 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-soft/70 transition hover:bg-sage-light hover:text-forest focus-visible:outline-2 focus-visible:outline-forest"
    >
      {visible ? <EyeOff size={17} /> : <Eye size={17} />}
    </button>
  )
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (
    location.state as
      | {
          from?: {
            pathname?: unknown
            search?: unknown
            hash?: unknown
          }
        }
      | null
      | undefined
  )?.from
  const returnPath =
    typeof from?.pathname === 'string' &&
    (from.pathname === '/dashboard' || from.pathname.startsWith('/dashboard/'))
      ? `${from.pathname}${typeof from.search === 'string' ? from.search : ''}${typeof from.hash === 'string' ? from.hash : ''}`
      : '/dashboard'
  const {
    user,
    isLoading,
    configurationError,
    sessionError,
    acceptSession,
  } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resetRequestSent, setResetRequestSent] = useState(false)
  const [signupRequestAccepted, setSignupRequestAccepted] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const copy = pageCopy[mode]

  if (isLoading) {
    return (
      <div className="grid min-h-[calc(100vh-76px)] place-items-center">
        <LoaderCircle className="animate-spin text-forest" aria-label="Checking your session" />
      </div>
    )
  }

  if ((mode === 'login' || mode === 'signup') && user) {
    return <Navigate to={mode === 'login' ? returnPath : '/dashboard'} replace />
  }

  const emailChanged = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value)
    setResetRequestSent(false)
    setFeedback(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback(null)

    if (!supabase) {
      setFeedback({
        type: 'error',
        message: configurationError ?? 'Supabase is not configured. Authentication is unavailable.',
      })
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (
      mode !== 'reset-password' &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setFeedback({ type: 'error', message: 'Enter a valid email address.' })
      return
    }

    if (mode === 'signup' && fullName.trim().length === 0) {
      setFeedback({ type: 'error', message: 'Enter your full name.' })
      return
    }

    if (mode === 'login' && password.length === 0) {
      setFeedback({ type: 'error', message: 'Enter your password.' })
      return
    }

    if ((mode === 'signup' || mode === 'reset-password') && password.length < 8) {
      setFeedback({ type: 'error', message: 'Choose a password with at least 8 characters.' })
      return
    }

    if (
      (mode === 'signup' || mode === 'reset-password') &&
      password !== confirmPassword
    ) {
      setFeedback({ type: 'error', message: 'The passwords do not match.' })
      return
    }

    if (mode === 'reset-password' && !user) {
      setFeedback({
        type: 'error',
        message: 'This password reset link is invalid or has expired. Request a new link to continue.',
      })
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })

        if (error) {
          setFeedback({ type: 'error', message: getAuthErrorMessage(error) })
        } else if (data.session) {
          acceptSession(data.session)
          navigate(returnPath, { replace: true })
        } else {
          setFeedback({
            type: 'error',
            message: 'Supabase did not establish a session. Check your project’s email confirmation settings and try again.',
          })
        }
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: fullName.trim() } },
        })

        if (error) {
          setFeedback({ type: 'error', message: getAuthErrorMessage(error) })
        } else if (data.user?.identities?.length === 0) {
          setFeedback({
            type: 'error',
            message: 'An account with this email may already exist. Try logging in instead.',
          })
        } else if (data.session) {
          acceptSession(data.session)
          navigate('/dashboard', { replace: true })
        } else if (data.user) {
          setSignupRequestAccepted(true)
          setFeedback({
            type: 'success',
            message: 'Supabase accepted the signup request, but this project requires email confirmation. Disable email confirmation in Supabase for the demo. This form will not send another confirmation request.',
          })
        } else {
          setFeedback({
            type: 'error',
            message: 'Supabase did not return an account. No signup success was confirmed.',
          })
        }
      } else if (mode === 'forgot-password') {
        const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
          redirectTo: `${window.location.origin}/reset-password`,
        })

        if (error) {
          setFeedback({ type: 'error', message: getAuthErrorMessage(error) })
        } else {
          setResetRequestSent(true)
          setFeedback({
            type: 'success',
            message: 'If an account exists for that email, Supabase accepted a password-reset request. Check your inbox. You can edit the email to request another link.',
          })
        }
      } else if (mode === 'reset-password') {
        const { data, error } = await supabase.auth.updateUser({ password })

        if (error) {
          setFeedback({ type: 'error', message: getAuthErrorMessage(error) })
        } else if (data.user) {
          navigate('/dashboard', { replace: true })
        } else {
          setFeedback({
            type: 'error',
            message: 'Supabase did not confirm the password update. Request a new reset link and try again.',
          })
        }
      }
    } catch (error: unknown) {
      setFeedback({ type: 'error', message: getAuthErrorMessage(error) })
    } finally {
      setIsSubmitting(false)
    }
  }

  const showPassword =
    mode === 'login' || mode === 'signup' || mode === 'reset-password'
  const passwordType = passwordVisible ? 'text' : 'password'
  const lockForm = isSubmitting || signupRequestAccepted

  if (mode === 'reset-password' && !user) {
    return (
      <section className="flex min-h-[calc(100vh-76px)] items-center justify-center px-5 py-16">
        <div className="w-full max-w-lg rounded-[28px] border border-ink/5 bg-white p-7 text-center shadow-[0_24px_70px_rgba(37,58,46,0.07)] sm:p-10">
          <Link to="/" aria-label="MENTRA home" className="mx-auto mb-7 grid size-14 place-items-center rounded-full bg-sage-light text-forest">
            <Sprout size={25} />
          </Link>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">A fresh start</p>
          <h1 className="mt-3 font-display text-4xl text-ink">Reset link needed.</h1>
          <p className="mt-4 text-sm leading-6 text-ink-soft">
            Open the password-reset link from your email, or request a new one.
          </p>
          <Link to="/forgot-password" className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark">
            Request a new link <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="flex min-h-[calc(100vh-76px)] items-center justify-center px-5 py-14 sm:py-16">
      <div className="w-full max-w-lg rounded-[28px] border border-ink/5 bg-white p-7 shadow-[0_24px_70px_rgba(37,58,46,0.07)] sm:p-10">
        <div className="text-center">
          <Link
            to="/"
            aria-label="Back to MENTRA home"
            className="mx-auto mb-7 grid size-14 place-items-center rounded-full bg-sage-light text-forest"
          >
            <Sprout size={25} />
          </Link>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">{copy.eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl text-ink">{copy.title}</h1>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-ink-soft">{copy.description}</p>
        </div>

        {(configurationError || sessionError) && (
          <div
            role="alert"
            className="mt-7 rounded-2xl border border-[#d8a57e]/30 bg-[#fff7ef] p-4 text-sm leading-6 text-[#765238]"
          >
            {configurationError ?? sessionError}
          </div>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <AuthField
              id="full-name"
              label="Full name"
              type="text"
              value={fullName}
              placeholder="Your name"
              autoComplete="name"
              icon={UserRound}
              onChange={(event) => setFullName(event.target.value)}
              disabled={lockForm}
              maxLength={120}
            />
          )}

          {mode !== 'reset-password' && (
            <AuthField
              id="email"
              label="Email address"
              type="email"
              value={email}
              placeholder="you@example.com"
              autoComplete={mode === 'signup' ? 'email' : 'username'}
              icon={Mail}
              onChange={emailChanged}
              disabled={lockForm}
            />
          )}

          {showPassword && (
            <AuthField
              id="password"
              label={mode === 'login' ? 'Password' : 'Create password'}
              type={passwordType}
              value={password}
              placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              icon={LockKeyhole}
              onChange={(event) => setPassword(event.target.value)}
              disabled={lockForm}
              minLength={mode === 'login' ? undefined : 8}
              trailing={
                <VisibilityToggle
                  visible={passwordVisible}
                  onClick={() => setPasswordVisible((visible) => !visible)}
                  label="password"
                />
              }
            />
          )}

          {(mode === 'signup' || mode === 'reset-password') && (
            <AuthField
              id="confirm-password"
              label="Confirm password"
              type={confirmPasswordVisible ? 'text' : 'password'}
              value={confirmPassword}
              placeholder="Re-enter your password"
              autoComplete="new-password"
              icon={LockKeyhole}
              onChange={(event) => setConfirmPassword(event.target.value)}
              disabled={lockForm}
              minLength={8}
              trailing={
                <VisibilityToggle
                  visible={confirmPasswordVisible}
                  onClick={() => setConfirmPasswordVisible((visible) => !visible)}
                  label="confirmation password"
                />
              }
            />
          )}

          {mode === 'login' && (
            <div className="-mt-2 text-right">
              <Link to="/forgot-password" className="text-xs font-semibold text-forest hover:underline">
                Forgot password?
              </Link>
            </div>
          )}

          {feedback && (
            <p
              role={feedback.type === 'error' ? 'alert' : 'status'}
              aria-live="polite"
              className={`rounded-2xl p-4 text-sm leading-6 ${
                feedback.type === 'error'
                  ? 'bg-[#fff3ef] text-[#8a4435]'
                  : 'bg-sage-light text-forest-dark'
              }`}
            >
              {feedback.message}
            </p>
          )}

          <button
            type="submit"
            disabled={
              !supabase ||
              isSubmitting ||
              resetRequestSent ||
              signupRequestAccepted
            }
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-white transition-colors hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-55"
          >
            {isSubmitting && <LoaderCircle size={17} className="animate-spin" />}
            {isSubmitting
              ? 'Please wait…'
              : mode === 'login'
                ? 'Log in'
                : mode === 'signup'
                    ? signupRequestAccepted
                      ? 'Request accepted'
                      : 'Create account'
                  : mode === 'forgot-password'
                    ? resetRequestSent
                      ? 'Reset request sent'
                      : 'Send reset link'
                    : 'Update password'}
            {!isSubmitting && <ArrowRight size={16} />}
          </button>
        </form>

        <div className="mt-6 flex flex-col items-center gap-3 text-center text-sm text-ink-soft">
          {mode === 'login' && (
            <p>
              New to MENTRA?{' '}
              <Link to="/signup" className="font-semibold text-forest hover:underline">
                Create an account
              </Link>
            </p>
          )}
          {mode === 'signup' && (
            <p>
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-forest hover:underline">
                Log in
              </Link>
            </p>
          )}
          {(mode === 'forgot-password' || mode === 'reset-password') && (
            <Link to="/login" className="inline-flex items-center gap-2 font-semibold text-forest hover:underline">
              <ArrowLeft size={14} /> Back to log in
            </Link>
          )}
        </div>
      </div>
    </section>
  )
}

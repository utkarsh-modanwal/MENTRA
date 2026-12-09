import { useEffect, useState } from 'react'
import {
  BookOpen,
  CalendarDays,
  CircleUserRound,
  ClipboardCheck,
  ChartNoAxesCombined,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Settings,
  Sprout,
  HeartPulse,
  UserRound,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { getAuthErrorMessage } from '../../lib/auth-errors'
import type { Database } from '../../lib/database.types'
import { getBrowserTimezone, syncProfileTimezone } from '../../lib/profile-timezone'
import { supabase } from '../../lib/supabase'
import { Brand } from './Brand'

export type ProfileSummary = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'full_name' | 'email' | 'timezone'
>

export type ProfileFeedback = {
  type: 'error' | 'success'
  message: string
}

export type DashboardOutletContext = {
  profile: ProfileSummary | null
  profileName: string
  isProfileLoading: boolean
  profileError: string | null
  isTimezoneReady: boolean
  timezoneError: string | null
  profileFeedback: ProfileFeedback | null
  isSavingProfile: boolean
  ensureProfileTimezone: () => Promise<void>
  saveProfileName: (fullName: string) => Promise<boolean>
  saveProfileSettings: (fullName: string, timezone: string) => Promise<boolean>
  signOut: () => Promise<void>
  clearProfileFeedback: () => void
  reloadProfile: () => void
}

const navigationGroups = [
  {
    label: 'Your space',
    links: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { to: '/dashboard/check-in', label: 'Daily check-in', icon: ClipboardCheck },
      { to: '/dashboard/history', label: 'Mood history', icon: CalendarDays },
      { to: '/dashboard/insights', label: 'Mood insights', icon: ChartNoAxesCombined },
      { to: '/dashboard/assessment', label: 'Wellness assessment', icon: HeartPulse },
      { to: '/dashboard/journal', label: 'Journal', icon: BookOpen },
    ],
  },
  {
    label: 'Personal',
    links: [
      { to: '/dashboard/profile', label: 'Profile', icon: UserRound },
      { to: '/dashboard/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export function DashboardLayout() {
  const navigate = useNavigate()
  const { user, sessionError, acceptSession } = useAuth()
  const [profile, setProfile] = useState<ProfileSummary | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [isTimezoneReady, setIsTimezoneReady] = useState(false)
  const [timezoneError, setTimezoneError] = useState<string | null>(null)
  const [profileFeedback, setProfileFeedback] = useState<ProfileFeedback | null>(null)
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileReloadCount, setProfileReloadCount] = useState(0)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    const activeSupabase = supabase
    const activeUser = user
    if (!activeUser || !activeSupabase) {
      setProfile(null)
      setProfileLoading(false)
      setIsTimezoneReady(false)
      return
    }

    let active = true
    setProfile(null)
    setProfileLoading(true)
    setProfileError(null)
    setIsTimezoneReady(false)
    setTimezoneError(null)
    setProfileFeedback(null)

    async function loadProfile(
      client: NonNullable<typeof activeSupabase>,
      profileUser: NonNullable<typeof activeUser>,
    ) {
      try {
        const { data, error } = await client
          .from('profiles')
          .select('full_name, email, timezone')
          .eq('id', profileUser.id)
          .maybeSingle()

        if (!active) return
        if (error) {
          setProfileError(getAuthErrorMessage(error))
          setTimezoneError(getAuthErrorMessage(error))
          return
        }
        if (!data) {
          setProfile(null)
          setTimezoneError('A profile is required to verify your local check-in date.')
          return
        }

        setProfile(data)
        try {
          const synchronizedProfile = await syncProfileTimezone(profileUser.id, data)
          if (!active) return
          setProfile(synchronizedProfile)
          setIsTimezoneReady(true)
        } catch (timezoneSyncError: unknown) {
          if (active) setTimezoneError(getAuthErrorMessage(timezoneSyncError))
        }
      } catch (error: unknown) {
        if (active) {
          setProfileError(getAuthErrorMessage(error))
          setTimezoneError(getAuthErrorMessage(error))
        }
      } finally {
        if (active) setProfileLoading(false)
      }
    }

    void loadProfile(activeSupabase, activeUser)

    return () => {
      active = false
    }
  }, [user, profileReloadCount])

  async function ensureProfileTimezone() {
    if (!user || !profile) {
      const error = new Error('Your profile is unavailable, so the local check-in date cannot be verified.')
      setTimezoneError(error.message)
      setIsTimezoneReady(false)
      throw error
    }

    try {
      if (profile.timezone) {
        setTimezoneError(null)
        setIsTimezoneReady(true)
        return
      }

      getBrowserTimezone()
      setIsTimezoneReady(false)
      const synchronizedProfile = await syncProfileTimezone(user.id, profile)
      setProfile(synchronizedProfile)
      setTimezoneError(null)
      setIsTimezoneReady(true)
    } catch (error: unknown) {
      setTimezoneError(getAuthErrorMessage(error))
      setIsTimezoneReady(false)
      throw error
    }
  }

  async function saveProfileName(fullName: string) {
    return saveProfileSettings(
      fullName,
      profile?.timezone ?? getBrowserTimezone(),
    )
  }

  async function saveProfileSettings(fullName: string, timezone: string) {
    const trimmedName = fullName.trim()
    const trimmedTimezone = timezone.trim()
    if (!trimmedName || trimmedName.length > 120) {
      setProfileFeedback({
        type: 'error',
        message: 'Enter a name between 1 and 120 characters.',
      })
      return false
    }

    try {
      new Intl.DateTimeFormat(undefined, { timeZone: trimmedTimezone })
    } catch {
      setProfileFeedback({
        type: 'error',
        message: 'Enter a valid IANA timezone, such as America/Los_Angeles.',
      })
      return false
    }

    if (!user || !supabase) {
      setProfileFeedback({
        type: 'error',
        message: 'Your profile could not be saved because your session is unavailable.',
      })
      return false
    }

    setIsSavingProfile(true)
    setProfileFeedback(null)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ full_name: trimmedName, timezone: trimmedTimezone })
        .eq('id', user.id)
        .select('full_name, email, timezone')
        .maybeSingle()

      if (error) {
        setProfileFeedback({
          type: 'error',
          message: getAuthErrorMessage(error),
        })
        return false
      }

      if (!data) {
        setProfile(null)
        setProfileFeedback({
          type: 'error',
          message: 'No profile was found for this account. Refresh the profile after its database record is available.',
        })
        return false
      }

      setProfile(data)
      setIsTimezoneReady(true)
      setTimezoneError(null)
      setProfileFeedback({
        type: 'success',
        message: 'Your profile has been updated.',
      })
      return true
    } catch (error: unknown) {
      setProfileFeedback({
        type: 'error',
        message: getAuthErrorMessage(error),
      })
      return false
    } finally {
      setIsSavingProfile(false)
    }
  }

  function clearProfileFeedback() {
    setProfileFeedback(null)
  }

  async function handleSignOut() {
    if (!supabase) {
      setLogoutError('Authentication is unavailable because Supabase is not configured.')
      return
    }

    setIsSigningOut(true)
    setLogoutError(null)

    try {
      const { error } = await supabase.auth.signOut()
      if (error) {
        setLogoutError(getAuthErrorMessage(error))
      } else {
        acceptSession(null)
        navigate('/login', { replace: true })
      }
    } catch (error: unknown) {
      setLogoutError(getAuthErrorMessage(error))
    } finally {
      setIsSigningOut(false)
    }
  }

  if (!user) return null

  const metadataName = user.user_metadata.full_name
  const displayName =
    profile?.full_name?.trim() ||
    (typeof metadataName === 'string' ? metadataName.trim() : '') ||
    'Your account'
  const profileName = profile?.full_name?.trim() ?? ''
  const displayEmail = profile?.email || user.email || ''
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
  const sidebarPosition = mobileSidebarOpen
    ? 'fixed inset-y-0 left-0 z-40 flex w-[min(84vw,280px)] lg:sticky lg:top-0 lg:bottom-auto lg:left-auto lg:z-auto'
    : 'hidden lg:sticky lg:top-0 lg:flex'

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {mobileSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          aria-label="Close dashboard navigation"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`${sidebarPosition} flex-col border-r border-ink/5 bg-white px-5 py-6 lg:h-screen lg:w-auto`}
      >
        <div className="flex items-center justify-between">
          <Brand />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-sage-light lg:hidden"
            aria-label="Close dashboard navigation"
            onClick={() => setMobileSidebarOpen(false)}
          >
            <X size={19} />
          </button>
        </div>

        <nav className="mt-12 min-h-0 flex-1 space-y-8 overflow-y-auto" aria-label="Dashboard navigation">
          {navigationGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-soft/60">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.links.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/dashboard'}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-sage-light text-forest'
                          : 'text-ink-soft hover:bg-paper hover:text-ink'
                      }`
                    }
                  >
                    <Icon size={17} />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-auto">
          <div className="mb-5 rounded-2xl bg-paper p-4">
            <span className="grid size-9 place-items-center rounded-xl bg-sage-light text-forest">
              <Sprout size={18} />
            </span>
            <p className="mt-3 text-xs font-semibold text-ink">A gentle reminder</p>
            <p className="mt-1 text-xs leading-5 text-ink-soft">
              This space is yours to use at your own pace.
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-ink/10 pt-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage text-xs font-bold text-forest">
              {profileLoading ? <LoaderCircle size={16} className="animate-spin" /> : initials || <CircleUserRound size={18} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
              <p className="truncate text-xs text-ink-soft">{displayEmail}</p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-label="Log out"
              title="Log out"
              className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-paper hover:text-forest disabled:opacity-50"
            >
              {isSigningOut ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <LogOut size={17} />
              )}
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-17 items-center justify-between border-b border-ink/5 bg-paper/90 px-5 backdrop-blur sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full text-ink hover:bg-sage-light lg:hidden"
              aria-label="Open dashboard navigation"
              aria-expanded={mobileSidebarOpen}
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="lg:hidden">
              <Brand />
            </div>
            <p className="hidden text-sm font-semibold text-ink-soft lg:block">
              Your private space
            </p>
          </div>
          <div className="hidden max-w-60 text-right sm:block">
            <p className="truncate text-xs font-semibold text-ink">{displayName}</p>
            <p className="truncate text-[11px] text-ink-soft">{displayEmail}</p>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-8 sm:py-11 lg:px-10">
          {[
            { key: 'session', message: sessionError },
            { key: 'logout', message: logoutError },
          ]
            .filter((notice) => notice.message)
            .map((notice) => (
              <div
                key={notice.key}
                role="alert"
                className="mb-6 rounded-2xl border border-[#d8a57e]/30 bg-[#fff7ef] p-4 text-sm leading-6 text-[#765238]"
              >
                {notice.message}
              </div>
            ))}
          <Outlet
            context={{
              profile,
              profileName,
              isProfileLoading: profileLoading,
              profileError,
              isTimezoneReady,
              timezoneError,
              profileFeedback,
              isSavingProfile,
              ensureProfileTimezone,
              saveProfileName,
              saveProfileSettings,
              signOut: handleSignOut,
              clearProfileFeedback,
              reloadProfile: () => setProfileReloadCount((count) => count + 1),
            } satisfies DashboardOutletContext}
          />
        </main>
      </div>
    </div>
  )
}

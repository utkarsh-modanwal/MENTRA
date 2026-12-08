import { useEffect, useState, type FormEvent } from 'react'
import { LoaderCircle, Sprout } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { MoodAnalyticsPanel } from '../components/mood/MoodAnalyticsPanel'
import { MoodCheckInPanel } from '../components/mood/MoodCheckInPanel'

export default function DashboardPage() {
  const {
    profile,
    profileName,
    isProfileLoading,
    profileError,
    isTimezoneReady,
    timezoneError,
    profileFeedback,
    isSavingProfile,
    ensureProfileTimezone,
    saveProfileName,
    clearProfileFeedback,
    reloadProfile,
  } = useOutletContext<DashboardOutletContext>()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [formError, setFormError] = useState<string | null>(null)
  const [analyticsRefreshKey, setAnalyticsRefreshKey] = useState(0)

  useEffect(() => {
    setFullName(profile?.full_name ?? '')
  }, [profile?.full_name])

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    const trimmedName = fullName.trim()

    if (!trimmedName || trimmedName.length > 120) {
      setFormError('Enter a name between 1 and 120 characters.')
      return
    }

    await saveProfileName(trimmedName)
  }

  const isNameChanged = fullName.trim() !== (profile?.full_name?.trim() ?? '')

  return (
    <div className="space-y-6">
      <section className="rounded-[28px] border border-ink/5 bg-white px-6 py-10 sm:px-10 sm:py-12">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-sage-light text-forest">
            {isProfileLoading ? (
              <LoaderCircle size={23} className="animate-spin" aria-label="Loading profile" />
            ) : (
              <Sprout size={27} strokeWidth={1.6} />
            )}
          </span>
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-forest">
            Your MENTRA space
          </p>
          {isProfileLoading ? (
            <div className="mt-3" role="status" aria-live="polite">
              <h1 className="font-display text-4xl text-ink sm:text-5xl">
                Loading your profile…
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                Your dashboard will be ready in a moment.
              </p>
            </div>
          ) : profileError ? (
            <div className="mt-3" role="alert">
              <h1 className="font-display text-4xl text-ink sm:text-5xl">
                We couldn’t load your profile.
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink-soft">{profileError}</p>
              <button
                type="button"
                onClick={reloadProfile}
                className="mt-6 min-h-11 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest transition-colors hover:bg-sage-light"
              >
                Try again
              </button>
            </div>
          ) : !profile ? (
            <div className="mt-3" role="status">
              <h1 className="font-display text-4xl text-ink sm:text-5xl">
                Your profile isn’t here yet.
              </h1>
              <p className="mt-4 text-sm leading-6 text-ink-soft">
                No profile record was returned for this account. Check that the profile migration and automatic profile creation are configured, then try again.
              </p>
              <button
                type="button"
                onClick={reloadProfile}
                className="mt-6 min-h-11 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest transition-colors hover:bg-sage-light"
              >
                Reload profile
              </button>
            </div>
          ) : (
            <>
              <h1 className="mt-3 font-display text-4xl text-ink sm:text-5xl">
                {profileName ? `Welcome back, ${profileName}.` : 'A space to check in.'}
              </h1>
              <p className="mt-5 text-sm leading-6 text-ink-soft">
                Take a gentle moment to notice how you’re feeling today.
              </p>
              <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-xs font-semibold text-forest">
                <span className="size-1.5 rounded-full bg-forest" />
                Your private dashboard is ready
              </div>
            </>
          )}
        </div>
      </section>

      {!isProfileLoading && !profileError && profile && (
        <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
              Your profile
            </p>
            <h2 className="mt-2 font-display text-3xl text-ink">Profile details</h2>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Update the name shown in your private MENTRA space.
            </p>
          </div>

          <form onSubmit={handleProfileSave} className="max-w-xl space-y-5">
            <div>
              <label htmlFor="profile-full-name" className="mb-2 block text-sm font-semibold text-ink">
                Full name
              </label>
              <input
                id="profile-full-name"
                name="full_name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value)
                  setFormError(null)
                  clearProfileFeedback()
                }}
                maxLength={120}
                required
                disabled={isSavingProfile}
                className="min-h-12 w-full rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm text-ink outline-none transition focus:border-forest/50 focus:ring-4 focus:ring-forest/10 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div>
              <p className="mb-2 text-sm font-semibold text-ink">Email address</p>
              <p className="rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft">
                {profile.email || 'No email address is available for this account.'}
              </p>
              <p className="mt-2 text-xs text-ink-soft">
                Email changes are managed by your authentication provider.
              </p>
            </div>

            {(formError || profileFeedback) && (
              <p
                role={formError || profileFeedback?.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-2xl p-4 text-sm leading-6 ${
                  formError || profileFeedback?.type === 'error'
                    ? 'bg-[#fff3ef] text-[#8a4435]'
                    : 'bg-sage-light text-forest-dark'
                }`}
              >
                {formError || profileFeedback?.message}
              </p>
            )}

            <button
              type="submit"
              disabled={isSavingProfile || !isNameChanged}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSavingProfile && <LoaderCircle size={16} className="animate-spin" />}
              {isSavingProfile ? 'Saving…' : 'Save changes'}
            </button>
          </form>
        </section>
      )}
      <MoodAnalyticsPanel refreshKey={analyticsRefreshKey} />
      <MoodCheckInPanel
        isTimezoneReady={isTimezoneReady}
        timezoneError={timezoneError}
        ensureProfileTimezone={ensureProfileTimezone}
        onSaved={() => setAnalyticsRefreshKey((key) => key + 1)}
      />
    </div>
  )
}

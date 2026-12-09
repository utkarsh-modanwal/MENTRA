import { useEffect, useState, type FormEvent } from 'react'
import { LoaderCircle, UserRound } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { SectionHeading } from '../components/ui/SectionHeading'
import { useAuth } from '../auth/AuthContext'
import { getBrowserTimezone } from '../lib/profile-timezone'

function formatAccountDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeZone: timezone,
  }).format(new Date(value))
}

export default function ProfilePage() {
  const { user } = useAuth()
  const {
    profile,
    isProfileLoading,
    profileError,
    profileFeedback,
    isSavingProfile,
    saveProfileSettings,
    reloadProfile,
    clearProfileFeedback,
  } = useOutletContext<DashboardOutletContext>()
  const [fullName, setFullName] = useState(profile?.full_name ?? '')
  const [timezone, setTimezone] = useState(profile?.timezone ?? '')
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    setFullName(profile?.full_name ?? '')
    setTimezone(profile?.timezone ?? '')
  }, [profile?.full_name, profile?.timezone])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    if (!fullName.trim()) {
      setFormError('Enter your full name.')
      return
    }
    if (!timezone.trim()) {
      setFormError('Enter your timezone using an IANA name, such as America/Los_Angeles.')
      return
    }
    await saveProfileSettings(fullName, timezone)
  }

  const changed =
    fullName.trim() !== (profile?.full_name?.trim() ?? '') ||
    timezone.trim() !== (profile?.timezone ?? '')

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="Your account"
        title="Profile"
        description="Keep the details that shape your private MENTRA space up to date."
      />
      {profileError && (
        <div role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm text-[#8a4435]">
          <p>{profileError}</p>
          <button type="button" onClick={reloadProfile} className="mt-2 font-semibold underline">Try again</button>
        </div>
      )}
      {isProfileLoading ? (
        <div role="status" className="flex items-center gap-3 rounded-[28px] bg-white p-8 text-sm text-ink-soft">
          <LoaderCircle size={18} className="animate-spin text-forest" /> Loading your profile…
        </div>
      ) : profile ? (
        <>
          <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-sage-light text-forest"><UserRound size={19} /></span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Account information</p>
                <h2 className="mt-1 font-display text-2xl text-ink">Personal details</h2>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="max-w-2xl space-y-5">
              <div>
                <label htmlFor="profile-name" className="mb-2 block text-sm font-semibold text-ink">Full name</label>
                <input id="profile-name" value={fullName} onChange={(event) => { setFullName(event.target.value); setFormError(null); clearProfileFeedback() }} maxLength={120} required disabled={isSavingProfile} className="min-h-12 w-full rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10" />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-ink">Email address</p>
                <p className="rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft">{profile.email || user?.email || 'No email address is available.'}</p>
                <p className="mt-2 text-xs text-ink-soft">Email changes are managed through your authentication provider.</p>
              </div>
              <div>
                <label htmlFor="profile-timezone" className="mb-2 block text-sm font-semibold text-ink">Timezone</label>
                <input
                  id="profile-timezone"
                  value={timezone}
                  onChange={(event) => { setTimezone(event.target.value); setFormError(null); clearProfileFeedback() }}
                  maxLength={100}
                  required
                  disabled={isSavingProfile}
                  placeholder="America/Los_Angeles"
                  aria-describedby="profile-timezone-help"
                  className="min-h-12 w-full rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10"
                />
                <p id="profile-timezone-help" className="mt-2 text-xs leading-5 text-ink-soft">
                  Use an IANA timezone name. Your daily check-in date follows this setting; past history remains unchanged.
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-ink">Account created</p>
                <p className="rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft">
                  {user?.created_at ? formatAccountDate(user.created_at, profile.timezone || getBrowserTimezone()) : 'Unavailable'}
                </p>
              </div>
              {(formError || profileFeedback) && (
                <p role={formError || profileFeedback?.type === 'error' ? 'alert' : 'status'} aria-live="polite" className={`rounded-2xl p-4 text-sm leading-6 ${formError || profileFeedback?.type === 'error' ? 'bg-[#fff3ef] text-[#8a4435]' : 'bg-sage-light text-forest-dark'}`}>
                  {formError || profileFeedback?.message}
                </p>
              )}
              <button type="submit" disabled={isSavingProfile || !changed} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-50">
                {isSavingProfile && <LoaderCircle size={16} className="animate-spin" />}
                {isSavingProfile ? 'Saving…' : 'Save profile'}
              </button>
            </form>
          </section>
          <p className="rounded-2xl bg-sage-light p-5 text-sm leading-6 text-ink-soft">
            Your profile and reflections are protected by Supabase row-level security and are only available to your authenticated account.
          </p>
        </>
      ) : !profileError ? (
        <p role="status" className="rounded-2xl bg-white p-6 text-sm text-ink-soft">No profile information is available for this account.</p>
      ) : null}
    </div>
  )
}

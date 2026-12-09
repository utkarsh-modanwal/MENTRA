import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, Footprints, LoaderCircle, Sprout, Wind } from 'lucide-react'
import { Link, useOutletContext } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { MoodAnalyticsPanel } from '../components/mood/MoodAnalyticsPanel'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { getAuthErrorMessage } from '../lib/auth-errors'
import {
  formatLocalDate,
  getDateStringInTimezone,
  loadMoodCheckIns,
  countMoodCheckIns,
  MOOD_OPTIONS,
  type MoodCheckIn,
} from '../lib/mood-check-ins'
import { loadJournalEntries, type JournalEntry } from '../lib/journal'
import { getBrowserTimezone } from '../lib/profile-timezone'
import { loadMoodAnalytics, type MoodAnalytics } from '../lib/mood-analytics'

function MetricCard({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <article className="rounded-2xl bg-paper p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <p className="mt-2 font-display text-3xl text-forest">{value}</p>
      <p className="mt-1 text-xs leading-5 text-ink-soft">{note}</p>
    </article>
  )
}

function OverviewLoading() {
  return (
    <div role="status" className="flex items-center gap-3 rounded-2xl bg-white p-6 text-sm text-ink-soft">
      <LoaderCircle size={18} className="animate-spin text-forest" />
      Gathering your recent check-ins and reflections…
    </div>
  )
}

function WellnessGuidance({ checkIns }: { checkIns: MoodCheckIn[] }) {
  const recentCheckIns = checkIns.slice(0, 3)
  const hasEnoughHistory = recentCheckIns.length === 3
  const recurringLowMood =
    hasEnoughHistory &&
    recentCheckIns.every((entry) => entry.mood === 'very_low' || entry.mood === 'low')
  const hasStressRelatedTag = recentCheckIns.some((entry) =>
    entry.emotion_tags.some((tag) =>
      tag === 'anxious' || tag === 'overwhelmed' || tag === 'stressed',
    ),
  )
  const suggestions = recurringLowMood
    ? [
        {
          icon: Wind,
          title: 'Pause for a few slow breaths',
          detail: 'If it feels comfortable, let each exhale be a little longer for a minute.',
        },
        {
          icon: BookOpen,
          title: 'Put a few thoughts on paper',
          detail: 'A few lines in your journal can be a gentle way to notice what is on your mind.',
        },
        {
          icon: Footprints,
          title: 'Take a little fresh-air break',
          detail: 'If it feels right and works for you, step outside or take a short, easy walk.',
        },
      ]
    : [
        {
          icon: BookOpen,
          title: 'Notice what has been helping',
          detail: 'You could jot down one small thing from your recent days that felt supportive.',
        },
        {
          icon: Footprints,
          title: 'Make room for a short break',
          detail: 'A gentle stretch or a few minutes away from a task can offer a change of pace.',
        },
        {
          icon: Wind,
          title: hasStressRelatedTag ? 'Try a breathing pause' : 'Take a mindful moment',
          detail: 'Pause for a few comfortable breaths and notice how you feel, without needing to change it.',
        },
      ]

  return (
    <section
      className="rounded-[28px] border border-forest/10 bg-white p-6 sm:p-8"
      aria-labelledby="wellness-guidance-heading"
    >
      <div className="flex items-start gap-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage-light text-forest">
          <Sprout size={22} strokeWidth={1.6} aria-hidden="true" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
            Early wellness signals
          </p>
          <h2 id="wellness-guidance-heading" className="mt-2 font-display text-2xl text-ink">
            Small ways to care for yourself
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            {!hasEnoughHistory
              ? 'There isn’t enough recent check-in history to notice a pattern yet. As you continue checking in, this space will reflect only what you choose to record.'
              : recurringLowMood
                ? 'Your three most recent check-ins were on the lower side. This is only a reflection of your entries, not a diagnosis. If it feels helpful, you might try one of these gentle ideas.'
                : 'Your three most recent check-ins don’t show a recurring low-mood pattern. Keep noticing how you feel at your own pace; these optional ideas are here whenever they help.'}
          </p>
        </div>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {suggestions.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="rounded-2xl bg-paper p-4">
            <Icon size={18} className="text-forest" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-xs leading-5 text-ink-soft">{detail}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const { profileName, profile, isProfileLoading, profileError } =
    useOutletContext<DashboardOutletContext>()
  const timezone = profile?.timezone ?? getBrowserTimezone()
  const [today, setToday] = useState(() => getDateStringInTimezone(new Date(), timezone))
  const [checkIns, setCheckIns] = useState<MoodCheckIn[]>([])
  const [totalCheckIns, setTotalCheckIns] = useState<number | null>(null)
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([])
  const [journalError, setJournalError] = useState<string | null>(null)
  const [isJournalLoading, setIsJournalLoading] = useState(true)
  const [analytics, setAnalytics] = useState<MoodAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const refresh = () => setToday(getDateStringInTimezone(new Date(), timezone))
    refresh()
    window.addEventListener('focus', refresh)
    const intervalId = window.setInterval(refresh, 60_000)
    return () => {
      window.removeEventListener('focus', refresh)
      window.clearInterval(intervalId)
    }
  }, [timezone])

  useEffect(() => {
    let active = true
    const userId = user?.id
    setIsLoading(true)
    setError(null)
    setJournalError(null)
    setJournalEntries([])
    setIsJournalLoading(true)
    if (!userId) {
      setError('Your session is unavailable. Sign in again to view your overview.')
      setIsLoading(false)
      setIsJournalLoading(false)
      return
    }

    void loadJournalEntries(userId, { pageSize: 3 })
      .then(({ entries }) => {
        if (active) setJournalEntries(entries)
      })
      .catch((loadError: unknown) => {
        if (active) setJournalError(getAuthErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsJournalLoading(false)
      })

    void Promise.all([
      loadMoodCheckIns(userId, { pageSize: 5 }),
      countMoodCheckIns(userId),
      loadMoodAnalytics(userId, today),
    ])
      .then(([recentCheckIns, count, moodAnalytics]) => {
        if (!active) return
        setCheckIns(recentCheckIns.entries)
        setTotalCheckIns(count)
        setAnalytics(moodAnalytics)
      })
      .catch((loadError: unknown) => {
        if (active) setError(getAuthErrorMessage(loadError))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [user?.id, today, reloadCount])

  const todayCheckIn = checkIns.find((entry) => entry.check_in_date === today)
  const moodLabel = todayCheckIn
    ? MOOD_OPTIONS.find((option) => option.value === todayCheckIn.mood)?.label
    : null

  return (
    <div className="space-y-7">
      <section className="rounded-[28px] border border-ink/5 bg-white px-6 py-10 sm:px-10 sm:py-12">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-sage-light text-forest">
            {isProfileLoading ? <LoaderCircle size={23} className="animate-spin" /> : <Sprout size={27} strokeWidth={1.6} />}
          </span>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-forest">Your MENTRA space</p>
          <h1 className="mt-3 font-display text-4xl text-ink sm:text-5xl">
            {profileError
              ? 'Your space is taking a moment.'
              : profileName
                ? `Welcome back, ${profileName}.`
                : 'A space to check in.'}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-ink-soft">
            {profileError ?? 'Take a gentle moment to notice how you are feeling today.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard/check-in" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark">
              {todayCheckIn ? 'View today’s check-in' : 'Start today’s check-in'} <ArrowRight size={15} />
            </Link>
            <Link to="/dashboard/journal" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest hover:bg-sage-light">
              Write in your journal <BookOpen size={15} />
            </Link>
          </div>
        </div>
      </section>

      {todayCheckIn && moodLabel && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-sage-light p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">Today’s mood</p>
            <p className="mt-1 font-display text-2xl text-ink">{moodLabel}</p>
            <p className="mt-1 text-sm text-ink-soft">Intensity {todayCheckIn.intensity}/5 · {formatLocalDate(today)}</p>
          </div>
          <Link to="/dashboard/history" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-semibold text-forest hover:bg-paper">
            View history <ArrowRight size={14} />
          </Link>
        </section>
      )}

      {isLoading ? (
        <OverviewLoading />
      ) : error ? (
        <div role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm leading-6 text-[#8a4435]">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadCount((count) => count + 1)} className="mt-2 font-semibold underline">
            Try again
          </button>
        </div>
      ) : analytics && totalCheckIns !== null ? (
        <>
          <section aria-label="Your activity" className="grid gap-3 sm:grid-cols-3">
            <MetricCard label="Total check-ins" value={String(totalCheckIns)} note="All the moments you have recorded" />
            <MetricCard label="This week" value={String(analytics.weekly.checkInCount)} note="Check-ins over the last 7 days" />
            <MetricCard label="This month" value={String(analytics.monthly.checkInCount)} note="Check-ins in the current calendar month" />
          </section>

          <MoodAnalyticsPanel timezone={timezone} analyticsData={analytics} />

          <WellnessGuidance checkIns={checkIns} />

          <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Your reflections</p>
                <h2 className="mt-2 font-display text-3xl text-ink">Recent check-ins</h2>
              </div>
              <Link to="/dashboard/history" className="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline">
                All history <ArrowRight size={14} />
              </Link>
            </div>
            {checkIns.length === 0 ? (
              <p className="rounded-2xl bg-paper p-5 text-sm leading-6 text-ink-soft">
                Your recent check-ins will appear here after your first daily reflection.
              </p>
            ) : (
              <div className="space-y-3">
                {checkIns.map((entry) => (
                  <article key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper p-4">
                    <div>
                      <p className="font-semibold text-ink">{MOOD_OPTIONS.find((option) => option.value === entry.mood)?.label ?? entry.mood}</p>
                      <p className="mt-1 text-xs text-ink-soft">{formatLocalDate(entry.check_in_date)} · Intensity {entry.intensity}/5</p>
                    </div>
                    {entry.emotion_tags.length > 0 && (
                      <p className="text-xs text-forest">{entry.emotion_tags.slice(0, 3).join(' · ')}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Your journal</p>
                <h2 className="mt-2 font-display text-3xl text-ink">Recent writing</h2>
              </div>
              <Link to="/dashboard/journal" className="inline-flex items-center gap-1 text-sm font-semibold text-forest hover:underline">
                Open journal <ArrowRight size={14} />
              </Link>
            </div>
            {isJournalLoading ? (
              <div role="status" className="flex items-center gap-3 rounded-2xl bg-paper p-5 text-sm text-ink-soft">
                <LoaderCircle size={16} className="animate-spin text-forest" /> Loading your recent entries…
              </div>
            ) : journalError ? (
              <div role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm leading-6 text-[#8a4435]">
                <p>{journalError}</p>
                <button type="button" onClick={() => setReloadCount((count) => count + 1)} className="mt-2 font-semibold underline">
                  Retry journal loading
                </button>
              </div>
            ) : journalEntries.length === 0 ? (
              <div className="rounded-2xl bg-paper p-5">
                <p className="font-semibold text-ink">A private page is ready for you.</p>
                <p className="mt-1 text-sm leading-6 text-ink-soft">Your recent journal entries will appear here.</p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-3">
                {journalEntries.map((entry) => (
                  <article key={entry.id} className="rounded-2xl bg-paper p-4">
                    <h3 className="truncate font-semibold text-ink">{entry.title}</h3>
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-ink-soft">{entry.content}</p>
                    <time className="mt-3 block text-xs text-ink-soft" dateTime={entry.created_at}>
                      {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: timezone }).format(new Date(entry.created_at))}
                    </time>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}

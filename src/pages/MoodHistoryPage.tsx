import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { LoaderCircle, Pencil, X } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { MoodHistoryList } from '../components/mood/MoodHistoryList'
import { SectionHeading } from '../components/ui/SectionHeading'
import { useAuth } from '../auth/AuthContext'
import { getAuthErrorMessage } from '../lib/auth-errors'
import type { EmotionTag, MoodValue } from '../lib/database.types'
import {
  deleteMoodCheckIn,
  EMOTION_OPTIONS,
  getDateStringInTimezone,
  INTENSITY_OPTIONS,
  loadMoodCheckIns,
  MAX_EMOTION_TAGS,
  MAX_REFLECTION_LENGTH,
  MOOD_OPTIONS,
  shiftDateString,
  updateMoodCheckIn,
  type MoodCheckIn,
  type MoodCheckInDraft,
} from '../lib/mood-check-ins'
import { getBrowserTimezone } from '../lib/profile-timezone'
import { MOOD_COLORS, MOOD_LABELS } from '../lib/mood-analytics'

type HistoryRange = 'month' | 'week' | 'all'

function getHistoryBounds(range: HistoryRange, today: string) {
  if (range === 'week') {
    return { fromDate: shiftDateString(today, -6), toDate: today }
  }
  if (range === 'month') {
    return { fromDate: `${today.slice(0, 7)}-01`, toDate: today }
  }
  return {}
}

function MoodCalendar({
  today,
  entries,
  timezone,
}: {
  today: string
  entries: MoodCheckIn[]
  timezone: string
}) {
  const [year, month] = today.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const entriesByDate = new Map(entries.map((entry) => [entry.check_in_date, entry]))
  const cells = [
    ...Array.from({ length: firstWeekday }, (_, index) => ({ key: `blank-${index}`, date: null })),
    ...Array.from({ length: daysInMonth }, (_, index) => ({
      key: `${today.slice(0, 7)}-${String(index + 1).padStart(2, '0')}`,
      date: `${today.slice(0, 7)}-${String(index + 1).padStart(2, '0')}`,
    })),
  ]

  return (
    <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Calendar view</p>
        <h2 className="mt-2 font-display text-2xl text-ink">
          {new Intl.DateTimeFormat(undefined, {
            month: 'long',
            year: 'numeric',
            timeZone: timezone,
          }).format(new Date(Date.UTC(year, month - 1, 15, 12)))}
        </h2>
        <p className="mt-2 text-sm text-ink-soft">Days with check-ins are marked with their recorded mood.</p>
      </div>
      <div role="grid" aria-label="Mood check-ins by day" className="grid grid-cols-7 gap-2 text-center">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <span key={day} className="py-2 text-xs font-semibold text-ink-soft">{day}</span>
        ))}
        {cells.map(({ key, date }) => {
          if (!date) return <span key={key} aria-hidden="true" />
          const entry = entriesByDate.get(date)
          return (
            <div
              key={key}
              role="gridcell"
              aria-label={entry ? `${date}: ${MOOD_LABELS[entry.mood]}` : `${date}: no check-in`}
              title={entry ? `${MOOD_LABELS[entry.mood]} · intensity ${entry.intensity}/5` : `${date}: no check-in`}
              className="grid aspect-square min-h-9 place-items-center rounded-xl bg-paper text-xs text-ink-soft"
              style={entry ? { backgroundColor: `${MOOD_COLORS[entry.mood]}25`, color: MOOD_COLORS[entry.mood] } : undefined}
            >
              <span className="font-semibold">{Number(date.slice(-2))}</span>
              {entry && <span className="size-1.5 rounded-full" style={{ backgroundColor: MOOD_COLORS[entry.mood] }} />}
            </div>
          )
        })}
      </div>
      <ul className="mt-5 flex flex-wrap gap-3" aria-label="Mood color key">
        {MOOD_OPTIONS.map(({ value, label }) => (
          <li key={value} className="inline-flex items-center gap-1.5 text-xs text-ink-soft">
            <span className="size-2 rounded-full" style={{ backgroundColor: MOOD_COLORS[value] }} />
            {label}
          </li>
        ))}
      </ul>
    </section>
  )
}

function MoodCheckInEditor({
  entry,
  isSaving,
  onCancel,
  onSave,
}: {
  entry: MoodCheckIn
  isSaving: boolean
  onCancel: () => void
  onSave: (draft: MoodCheckInDraft) => Promise<void>
}) {
  const [mood, setMood] = useState<MoodValue>(entry.mood)
  const [intensity, setIntensity] = useState(entry.intensity)
  const [tags, setTags] = useState<EmotionTag[]>(entry.emotion_tags)
  const [reflection, setReflection] = useState(entry.reflection ?? '')
  const [error, setError] = useState<string | null>(null)

  function toggleTag(tag: EmotionTag) {
    setTags((current) => {
      if (current.includes(tag)) return current.filter((value) => value !== tag)
      if (current.length >= MAX_EMOTION_TAGS) return current
      return [...current, tag]
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    try {
      await onSave({
        mood,
        intensity,
        emotion_tags: tags,
        reflection: reflection.trim() || null,
      })
    } catch (saveError: unknown) {
      setError(getAuthErrorMessage(saveError))
    }
  }

  return (
    <section className="rounded-[28px] border border-forest/15 bg-sage-light/50 p-6 sm:p-8" aria-labelledby="edit-checkin-title">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Pencil size={18} className="text-forest" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Edit reflection</p>
            <h2 id="edit-checkin-title" className="mt-1 font-display text-2xl text-ink">
              {entry.check_in_date}
            </h2>
          </div>
        </div>
        <button type="button" onClick={onCancel} aria-label="Cancel editing" className="grid size-10 place-items-center rounded-full text-ink-soft hover:bg-white">
          <X size={18} />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Mood</legend>
          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((option) => (
              <label key={option.value} className="cursor-pointer">
                <input className="peer sr-only" type="radio" name="edit-mood" checked={mood === option.value} onChange={() => setMood(option.value)} disabled={isSaving} />
                <span className="inline-flex min-h-10 items-center rounded-full border border-ink/10 bg-white px-4 text-sm text-ink-soft peer-checked:border-forest peer-checked:bg-sage-light peer-checked:font-semibold peer-checked:text-forest peer-focus-visible:outline-2 peer-focus-visible:outline-forest">
                  {option.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-semibold text-ink" htmlFor="edit-mood-intensity">
          Intensity
          <select id="edit-mood-intensity" value={intensity} onChange={(event) => setIntensity(Number(event.target.value))} disabled={isSaving} className="mt-2 min-h-11 w-full rounded-xl border border-ink/10 bg-white px-3 text-sm font-normal">
            {INTENSITY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.value} — {option.label}</option>)}
          </select>
        </label>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-ink">Emotions (up to {MAX_EMOTION_TAGS})</legend>
          <div className="flex flex-wrap gap-2">
            {EMOTION_OPTIONS.map(({ value, label }) => {
              const checked = tags.includes(value)
              return (
                <label key={value} className="cursor-pointer">
                  <input className="peer sr-only" type="checkbox" checked={checked} disabled={isSaving || (!checked && tags.length >= MAX_EMOTION_TAGS)} onChange={() => toggleTag(value)} />
                  <span className="inline-flex min-h-9 items-center rounded-full border border-ink/10 bg-white px-3 text-xs text-ink-soft peer-checked:border-forest peer-checked:bg-sage-light peer-checked:text-forest peer-focus-visible:outline-2 peer-focus-visible:outline-forest">
                    {label}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
        <label className="block text-sm font-semibold text-ink" htmlFor="edit-mood-reflection">
          Reflection
          <textarea id="edit-mood-reflection" value={reflection} onChange={(event) => setReflection(event.target.value)} maxLength={MAX_REFLECTION_LENGTH} rows={4} disabled={isSaving} className="mt-2 w-full rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm font-normal leading-6" />
        </label>
        {error && <p role="alert" className="rounded-2xl bg-[#fff3ef] p-4 text-sm text-[#8a4435]">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={isSaving} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white disabled:opacity-60">
            {isSaving && <LoaderCircle size={16} className="animate-spin" />} Save changes
          </button>
          <button type="button" onClick={onCancel} disabled={isSaving} className="min-h-11 rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink-soft">Cancel</button>
        </div>
      </form>
    </section>
  )
}

export default function MoodHistoryPage() {
  const { user } = useAuth()
  const { profile } = useOutletContext<DashboardOutletContext>()
  const timezone = profile?.timezone ?? getBrowserTimezone()
  const [today, setToday] = useState(() => getDateStringInTimezone(new Date(), timezone))
  const [range, setRange] = useState<HistoryRange>('month')
  const [entries, setEntries] = useState<MoodCheckIn[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [editingEntry, setEditingEntry] = useState<MoodCheckIn | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [reloadCount, setReloadCount] = useState(0)
  const bounds = useMemo(() => getHistoryBounds(range, today), [range, today])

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
    setIsLoading(true)
    setError(null)
    setEntries([])
    if (!user?.id) {
      setError('Your session is unavailable. Sign in again to view your history.')
      setIsLoading(false)
      return
    }

    void loadMoodCheckIns(user.id, {
      ...bounds,
      pageSize: range === 'month' ? 40 : range === 'week' ? 10 : undefined,
    })
      .then(({ entries: loadedEntries, hasMore: moreAvailable }) => {
        if (!active) return
        setEntries(loadedEntries)
        setHasMore(range === 'all' && moreAvailable)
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
  }, [user?.id, bounds, range, reloadCount])

  async function handleSave(draft: MoodCheckInDraft) {
    if (!user?.id || !editingEntry) throw new Error('Your session is unavailable.')
    setIsSaving(true)
    setError(null)
    try {
      const saved = await updateMoodCheckIn(user.id, editingEntry.id, draft)
      setEntries((current) => current.map((entry) => entry.id === saved.id ? saved : entry))
      setEditingEntry(null)
      setFeedback('Your check-in has been updated.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(entry: MoodCheckIn) {
    if (!user?.id) {
      setError('Your session is unavailable. Sign in again before deleting.')
      return
    }
    if (!window.confirm(`Delete your check-in from ${entry.check_in_date}? This cannot be undone.`)) return

    setError(null)
    setFeedback(null)
    try {
      await deleteMoodCheckIn(user.id, entry.id)
      setEntries((current) => current.filter((candidate) => candidate.id !== entry.id))
      setFeedback('Your check-in has been deleted.')
      if (editingEntry?.id === entry.id) setEditingEntry(null)
    } catch (deleteError: unknown) {
      setError(getAuthErrorMessage(deleteError))
    }
  }

  async function handleLoadMore() {
    const lastEntry = entries[entries.length - 1]
    if (!user?.id || !lastEntry || !hasMore || isLoadingMore) return
    setIsLoadingMore(true)
    setError(null)
    try {
      const result = await loadMoodCheckIns(user.id, { beforeDate: lastEntry.check_in_date })
      setEntries((current) => [...current, ...result.entries])
      setHasMore(result.hasMore)
    } catch (loadError: unknown) {
      setError(getAuthErrorMessage(loadError))
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="A private record"
        title="Mood history"
        description="Revisit your recorded moments. Your check-in dates follow the timezone saved in your profile."
      />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <label htmlFor="history-range" className="text-sm font-semibold text-ink">
          Show
          <select id="history-range" value={range} onChange={(event) => setRange(event.target.value as HistoryRange)} className="ml-3 min-h-11 rounded-xl border border-ink/10 bg-white px-3 font-normal">
            <option value="month">This month</option>
            <option value="week">Last 7 days</option>
            <option value="all">All check-ins</option>
          </select>
        </label>
        <p className="text-sm text-ink-soft">{entries.length} {entries.length === 1 ? 'check-in' : 'check-ins'} shown</p>
      </div>
      {range === 'month' && <MoodCalendar today={today} entries={entries} timezone={timezone} />}
      {editingEntry && (
        <MoodCheckInEditor
          key={editingEntry.id}
          entry={editingEntry}
          isSaving={isSaving}
          onCancel={() => setEditingEntry(null)}
          onSave={handleSave}
        />
      )}
      {feedback && <p role="status" className="rounded-2xl bg-sage-light p-4 text-sm text-forest">{feedback}</p>}
      <MoodHistoryList
        entries={entries}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        hasMore={hasMore}
        error={error}
        timezone={timezone}
        onRetry={() => setReloadCount((count) => count + 1)}
        onLoadMore={() => void handleLoadMore()}
        onEdit={setEditingEntry}
        onDelete={(entry) => void handleDelete(entry)}
      />
      {isLoadingMore && <div role="status" className="sr-only">Loading earlier check-ins</div>}
    </div>
  )
}

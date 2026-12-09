import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { getAuthErrorMessage } from '../../lib/auth-errors'
import {
  getDateStringInTimezone,
  getLocalDateString,
  loadMoodCheckIns,
  saveMoodCheckIn,
  type MoodCheckIn,
  type MoodCheckInDraft,
} from '../../lib/mood-check-ins'
import { getBrowserTimezone } from '../../lib/profile-timezone'
import { MoodCheckInForm } from './MoodCheckInForm'
import { MoodHistoryList } from './MoodHistoryList'

export function MoodCheckInPanel({
  isTimezoneReady,
  timezoneError,
  timezone,
  ensureProfileTimezone,
  onSaved,
}: {
  isTimezoneReady: boolean
  timezoneError: string | null
  timezone: string | null
  ensureProfileTimezone: () => Promise<void>
  onSaved?: () => void
}) {
  const { user } = useAuth()
  const [entries, setEntries] = useState<MoodCheckIn[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [localDate, setLocalDate] = useState(() =>
    timezone
      ? getDateStringInTimezone(new Date(), timezone)
      : getLocalDateString(),
  )
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let active = true
    const userId = user?.id

    setEntries([])
    setHasMore(false)
    setIsLoading(true)
    setError(null)

    if (!userId) {
      setError('Your session is unavailable. Sign in again to view your check-ins.')
      setIsLoading(false)
      return
    }

    void loadMoodCheckIns(userId)
      .then((result) => {
        if (!active) return
        setEntries(result.entries)
        setHasMore(result.hasMore)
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
  }, [user?.id, reloadCount])

  useEffect(() => {
    const updateLocalDate = () =>
      setLocalDate(
        timezone
          ? getDateStringInTimezone(new Date(), timezone)
          : getLocalDateString(),
      )
    updateLocalDate()
    window.addEventListener('focus', updateLocalDate)
    const intervalId = window.setInterval(updateLocalDate, 60_000)
    return () => {
      window.removeEventListener('focus', updateLocalDate)
      window.clearInterval(intervalId)
    }
  }, [timezone])

  async function handleSave(draft: MoodCheckInDraft) {
    await ensureProfileTimezone()
    const checkInDate = timezone
      ? getDateStringInTimezone(new Date(), timezone)
      : getLocalDateString()
    const savedEntry = await saveMoodCheckIn(checkInDate, draft)
    setLocalDate(checkInDate)
    setEntries((current) =>
      [savedEntry, ...current.filter((entry) => entry.id !== savedEntry.id)].sort(
        (left, right) => right.check_in_date.localeCompare(left.check_in_date),
      ),
    )
    setError(null)
    onSaved?.()
    return savedEntry
  }

  async function handleLoadMore() {
    const userId = user?.id
    const lastEntry = entries[entries.length - 1]
    if (!userId || !lastEntry || !hasMore || isLoadingMore) return

    setIsLoadingMore(true)
    setError(null)
    try {
      const result = await loadMoodCheckIns(userId, {
        beforeDate: lastEntry.check_in_date,
      })
      setEntries((current) => {
        const existingIds = new Set(current.map((entry) => entry.id))
        return [
          ...current,
          ...result.entries.filter((entry) => !existingIds.has(entry.id)),
        ]
      })
      setHasMore(result.hasMore)
    } catch (loadError: unknown) {
      setError(getAuthErrorMessage(loadError))
    } finally {
      setIsLoadingMore(false)
    }
  }

  const existingToday =
    entries.find((entry) => entry.check_in_date === localDate) ?? null

  return (
    <div className="space-y-6">
      <MoodCheckInForm
        today={localDate}
        existingToday={existingToday}
        isCheckingToday={
          (isLoading && entries.length === 0) ||
          (!isTimezoneReady && !timezoneError)
        }
        timezoneError={timezoneError}
        onSave={handleSave}
      />
      <MoodHistoryList
        entries={entries}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        hasMore={hasMore}
        error={error}
        timezone={timezone ?? getBrowserTimezone()}
        onRetry={() => setReloadCount((count) => count + 1)}
        onLoadMore={() => void handleLoadMore()}
      />
    </div>
  )
}

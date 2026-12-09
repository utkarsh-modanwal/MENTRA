import { useEffect, useState } from 'react'
import { LoaderCircle, Sprout } from 'lucide-react'
import { useAuth } from '../../auth/AuthContext'
import { getAuthErrorMessage } from '../../lib/auth-errors'
import {
  formatAnalyticsDate,
  formatAverageIntensity,
  getMoodScalePosition,
  loadMoodAnalytics,
  MOOD_COLORS,
  MOOD_LABELS,
  MOOD_SCALE,
  type MoodAnalytics,
} from '../../lib/mood-analytics'
import type { MoodValue } from '../../lib/database.types'
import {
  EMOTION_OPTIONS,
  getDateStringInTimezone,
} from '../../lib/mood-check-ins'
import { getBrowserTimezone } from '../../lib/profile-timezone'

type ChartPoint = {
  date: string
  weekday: string
  mood: MoodValue
  x: number
  y: number
}

function WeeklyMoodChart({ analytics }: { analytics: MoodAnalytics }) {
  const { days } = analytics.weekly
  const points = days.map<ChartPoint | null>((day, index) => {
    if (!day.mood) return null
    return {
      date: day.date,
      weekday: day.weekday,
      mood: day.mood,
      x: 35 + index * 46,
      y: 120 - (getMoodScalePosition(day.mood) - 1) * 23,
    }
  })
  const segments = points.flatMap((point, index) => {
    const previous = index > 0 ? points[index - 1] : null
    return point && previous
      ? [{ x1: previous.x, y1: previous.y, x2: point.x, y2: point.y }]
      : []
  })

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">Daily mood pattern</p>
        <p className="text-xs text-ink-soft">Mood from very low to great</p>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-paper/80 p-3 sm:p-5">
        <svg
          viewBox="0 0 346 154"
          className="h-auto w-full min-w-[320px] sm:min-w-0"
          role="img"
          aria-label={`Mood pattern for the last seven days: ${days
            .map((day) => `${day.weekday}: ${day.mood ? MOOD_LABELS[day.mood] : 'no check-in'}`)
            .join(', ')}`}
        >
          {[0, 1, 2, 3, 4].map((step) => (
            <g key={step}>
              <line
                x1="25"
                y1={28 + step * 23}
                x2="332"
                y2={28 + step * 23}
                stroke="#20352c"
                strokeOpacity="0.08"
                strokeDasharray={step === 4 ? undefined : '3 5'}
              />
              <text
                x="0"
                y={31 + step * 23}
                fill="#52645c"
                fontSize="8"
                className="font-sans"
              >
                {['Great', 'Good', 'Okay', 'Low', 'Very low'][step]}
              </text>
            </g>
          ))}
          {segments.map((segment, index) => (
            <line
              key={index}
              x1={segment.x1}
              y1={segment.y1}
              x2={segment.x2}
              y2={segment.y2}
              stroke="#83a68e"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ))}
          {points.map((point, index) =>
            point ? (
              <circle
                key={point.date}
                cx={point.x}
                cy={point.y}
                r="5"
                fill={MOOD_COLORS[point.mood]}
                stroke="white"
                strokeWidth="2"
              >
                <title>
                  {point.weekday}, {point.date}: {MOOD_LABELS[point.mood]}
                </title>
              </circle>
            ) : (
              <g key={days[index].date}>
                <circle
                  cx={35 + index * 46}
                  cy="132"
                  r="3"
                  fill="#52645c"
                  fillOpacity="0.35"
                />
                <title>{days[index].weekday}: no check-in</title>
              </g>
            ),
          )}
          {days.map((day, index) => (
            <text
              key={day.date}
              x={35 + index * 46}
              y="151"
              textAnchor="middle"
              fill="#52645c"
              fontSize="9"
              className="font-sans"
            >
              {day.weekday}
            </text>
          ))}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-soft">
        {days.map((day) => (
          <span key={day.date} className="inline-flex items-center gap-1.5">
            <span
              className={`size-2 rounded-full ${day.mood ? '' : 'bg-ink/20'}`}
              style={day.mood ? { backgroundColor: MOOD_COLORS[day.mood] } : undefined}
              aria-hidden="true"
            />
            <time dateTime={day.date}>
              {formatAnalyticsDate(day.date, { month: 'short', day: 'numeric' })}
            </time>
            {day.mood ? ` · ${MOOD_LABELS[day.mood]}` : ' · No check-in'}
          </span>
        ))}
      </div>
    </div>
  )
}

function MonthlyMoodChart({ analytics }: { analytics: MoodAnalytics }) {
  const { dailyTrend, checkInCount, startDate } = analytics.monthly
  const points = dailyTrend.map<ChartPoint | null>((day, index) => {
    if (!day.mood) return null
    const lastIndex = Math.max(1, dailyTrend.length - 1)
    return {
      date: day.date,
      weekday: day.weekday,
      mood: day.mood,
      x: 30 + (index * 302) / lastIndex,
      y: 120 - (getMoodScalePosition(day.mood) - 1) * 22,
    }
  })
  const segments = points.flatMap((point, index) => {
    const previous = index > 0 ? points[index - 1] : null
    return point && previous
      ? [{ x1: previous.x, y1: previous.y, x2: point.x, y2: point.y }]
      : []
  })

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">Monthly mood trend</p>
        <p className="text-xs text-ink-soft">{formatAnalyticsDate(startDate, { month: 'long', year: 'numeric' })}</p>
      </div>
      {checkInCount === 0 ? (
        <p className="rounded-2xl bg-paper p-4 text-sm leading-6 text-ink-soft">
          Your monthly mood trend will appear after your first check-in this month.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-paper/80 p-3 sm:p-5">
          <svg
            viewBox="0 0 346 150"
            className="h-auto w-full min-w-85"
            role="img"
            aria-label={`Mood trend for ${formatAnalyticsDate(startDate, { month: 'long', year: 'numeric' })}: ${dailyTrend.map((day) => `${day.date.slice(-2)} ${day.mood ? MOOD_LABELS[day.mood] : 'no check-in'}`).join(', ')}`}
          >
            {[0, 1, 2, 3, 4].map((step) => (
              <g key={step}>
                <line x1="25" y1={28 + step * 22} x2="336" y2={28 + step * 22} stroke="#20352c" strokeOpacity="0.08" strokeDasharray={step === 4 ? undefined : '3 5'} />
                <text x="0" y={31 + step * 22} fill="#52645c" fontSize="8">
                  {['Great', 'Good', 'Okay', 'Low', 'Very low'][step]}
                </text>
              </g>
            ))}
            {segments.map((segment, index) => (
              <line key={index} x1={segment.x1} y1={segment.y1} x2={segment.x2} y2={segment.y2} stroke="#83a68e" strokeWidth="2" strokeLinecap="round" />
            ))}
            {points.map((point) => point && (
              <circle key={point.date} cx={point.x} cy={point.y} r="3.5" fill={MOOD_COLORS[point.mood]} stroke="white" strokeWidth="1.5">
                <title>{point.date}: {MOOD_LABELS[point.mood]}</title>
              </circle>
            ))}
            {dailyTrend.map((day, index) => {
              const dayNumber = Number(day.date.slice(-2))
              if (dayNumber !== 1 && dayNumber % 5 !== 0 && dayNumber !== dailyTrend.length) return null
              return (
                <text key={day.date} x={30 + (index * 302) / Math.max(1, dailyTrend.length - 1)} y="145" textAnchor="middle" fill="#52645c" fontSize="8">
                  {dayNumber}
                </text>
              )
            })}
          </svg>
        </div>
      )}
    </div>
  )
}

function MoodComparison({
  label,
  current,
  previous,
  currentPeriod,
  previousPeriod,
}: {
  label: string
  current: {
    checkInCount: number
    averageMoodScore: number | null
  }
  previous: MoodAnalytics['weekly']['previousPeriod']
  currentPeriod: string
  previousPeriod: string
}) {
  const currentScore = current.averageMoodScore
  const previousScore = previous.averageMoodScore
  let observation = 'More check-ins are needed in both periods before comparing mood averages.'
  if (current.checkInCount >= 2 && previous.checkInCount >= 2 && currentScore !== null && previousScore !== null) {
    const change = currentScore - previousScore
    observation = change >= 0.3
      ? 'Average recorded mood was higher in the current period.'
      : change <= -0.3
        ? 'Average recorded mood was lower in the current period.'
        : 'Average recorded mood was similar across both periods.'
  }

  return (
    <article className="rounded-2xl bg-paper p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{label}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-ink-soft">{currentPeriod}</p>
          <p className="mt-1 font-display text-2xl text-forest">{currentScore === null ? '—' : `${currentScore.toFixed(1)} / 5`}</p>
        </div>
        <div>
          <p className="text-xs text-ink-soft">{previousPeriod}</p>
          <p className="mt-1 font-display text-2xl text-ink-soft">{previousScore === null ? '—' : `${previousScore.toFixed(1)} / 5`}</p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-soft">{observation}</p>
    </article>
  )
}

function MoodDistribution({ analytics }: { analytics: MoodAnalytics }) {
  const { moodCounts, checkInCount } = analytics.monthly

  return (
    <div>
      <p className="mb-4 text-sm font-semibold text-ink">Mood distribution</p>
      {checkInCount === 0 ? (
        <p className="rounded-2xl bg-paper p-4 text-sm leading-6 text-ink-soft">
          There are no check-ins in this month yet.
        </p>
      ) : (
        <div className="space-y-3">
          {MOOD_SCALE.map((mood) => {
            const count = moodCounts[mood]
            const percentage = (count / checkInCount) * 100
            return (
              <div key={mood} className="grid grid-cols-[76px_minmax(0,1fr)_42px] items-center gap-3">
                <span className="text-xs text-ink-soft">{MOOD_LABELS[mood]}</span>
                <div
                  className="h-2.5 overflow-hidden rounded-full bg-paper-deep"
                  role="img"
                  aria-label={`${MOOD_LABELS[mood]}: ${count} ${count === 1 ? 'check-in' : 'check-ins'}`}
                >
                  <div
                    className="h-full rounded-full transition-[width]"
                    style={{ width: `${percentage}%`, backgroundColor: MOOD_COLORS[mood] }}
                  />
                </div>
                <span className="text-right text-xs font-medium text-ink">
                  {count} · {Math.round(percentage)}%
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function EmotionTrends({ analytics }: { analytics: MoodAnalytics }) {
  const { emotions, checkInCount } = analytics.monthly
  const maxCount = emotions[0]?.count ?? 0

  return (
    <div>
      <p className="mb-4 text-sm font-semibold text-ink">Emotion tags this month</p>
      {emotions.length === 0 ? (
        <p className="rounded-2xl bg-paper p-4 text-sm leading-6 text-ink-soft">
          {checkInCount > 0
            ? 'No emotion tags were selected in this month’s check-ins.'
            : 'Emotion trends will appear after your first check-in with tags.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {emotions.map(({ tag, count }) => {
            const label =
              EMOTION_OPTIONS.find((option) => option.value === tag)?.label ?? tag
            return (
              <li key={tag} className="grid grid-cols-[88px_minmax(0,1fr)_24px] items-center gap-3">
                <span className="truncate text-xs text-ink-soft">{label}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-paper-deep">
                  <span
                    className="block h-full rounded-full bg-forest/70"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </span>
                <span className="text-right text-xs font-semibold text-ink">{count}</span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function PersonalInsights({ analytics }: { analytics: MoodAnalytics }) {
  const { weekly, monthly } = analytics
  const hasEnoughData =
    weekly.checkInCount >= 2 ||
    monthly.checkInCount >= 2 ||
    (weekly.checkInCount >= 2 && weekly.previousPeriod.checkInCount >= 2)

  if (!hasEnoughData) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-sage-light p-4">
        <Sprout size={18} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
        <p className="text-sm leading-6 text-ink-soft">
          Personal observations will appear after a few check-ins. Insights are based only on what you record.
        </p>
      </div>
    )
  }

  const insights: string[] = []
  if (weekly.checkInCount > 0) {
    insights.push(
      `You checked in on ${new Set(weekly.days.filter((day) => day.mood).map((day) => day.date)).size} of the last 7 days.`,
    )
  }
  if (monthly.checkInCount >= 2 && monthly.mostFrequentMoods.length > 0) {
    const moodNames = monthly.mostFrequentMoods.map((mood) => MOOD_LABELS[mood].toLowerCase())
    insights.push(
      `${moodNames.length > 1 ? 'Your most frequently recorded moods are' : 'Your most frequently recorded mood is'} ${moodNames.join(' and ')} this month (${monthly.moodCounts[monthly.mostFrequentMoods[0]]} ${monthly.moodCounts[monthly.mostFrequentMoods[0]] === 1 ? 'check-in' : 'check-ins'}).`,
    )
  }
  const previousWeekAverage = weekly.previousPeriod.averageMoodScore
  if (
    weekly.checkInCount >= 2 &&
    weekly.previousPeriod.checkInCount >= 2 &&
    weekly.averageMoodScore !== null &&
    previousWeekAverage !== null
  ) {
    const difference = weekly.averageMoodScore - previousWeekAverage
    if (difference >= 0.3) insights.push('Your average recorded mood was higher than in the previous 7-day period.')
    else if (difference <= -0.3) insights.push('Your average recorded mood was lower than in the previous 7-day period.')
  }
  if (monthly.checkInCount >= 2 && monthly.previousPeriod.checkInCount >= 2) {
    const currentTopEmotion = monthly.emotions[0]
    const previousEmotionCount =
      monthly.previousPeriod.emotions.find(({ tag }) => tag === currentTopEmotion?.tag)?.count ?? 0
    if (currentTopEmotion && currentTopEmotion.count > previousEmotionCount) {
      const label =
        EMOTION_OPTIONS.find(({ value }) => value === currentTopEmotion.tag)?.label ??
        currentTopEmotion.tag
      insights.push(`${label} appeared more often in this month-to-date period than in the comparable period last month.`)
    }
  }

  return (
    <ul className="space-y-3">
      {insights.map((insight) => (
        <li key={insight} className="flex items-start gap-3 rounded-2xl bg-sage-light p-4">
          <Sprout size={18} className="mt-0.5 shrink-0 text-forest" aria-hidden="true" />
          <p className="text-sm leading-6 text-ink-soft">{insight}</p>
        </li>
      ))}
    </ul>
  )
}

export function MoodAnalyticsPanel({
  timezone,
  refreshKey = 0,
  analyticsData,
}: {
  timezone: string | null
  refreshKey?: number
  analyticsData?: MoodAnalytics
}) {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState<MoodAnalytics | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [today, setToday] = useState(() =>
    getDateStringInTimezone(new Date(), timezone ?? getBrowserTimezone()),
  )
  const [reloadCount, setReloadCount] = useState(0)
  const todayString = today

  useEffect(() => {
    let active = true
    const userId = user?.id

    if (analyticsData) {
      setAnalytics(analyticsData)
      setIsLoading(false)
      setError(null)
      return () => {
        active = false
      }
    }

    setAnalytics(null)
    setIsLoading(true)
    setError(null)
    if (!userId) {
      setError('Your session is unavailable. Sign in again to view analytics.')
      setIsLoading(false)
      return
    }

    void loadMoodAnalytics(userId, todayString)
      .then((result) => {
        if (active) setAnalytics(result)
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
  }, [user?.id, todayString, reloadCount, refreshKey, analyticsData])

  useEffect(() => {
    const refreshLocalDate = () =>
      setToday(getDateStringInTimezone(new Date(), timezone ?? getBrowserTimezone()))
    refreshLocalDate()
    window.addEventListener('focus', refreshLocalDate)
    const intervalId = window.setInterval(refreshLocalDate, 60_000)
    return () => {
      window.removeEventListener('focus', refreshLocalDate)
      window.clearInterval(intervalId)
    }
  }, [timezone])

  const monthLabel = formatAnalyticsDate(
    analytics?.monthly.startDate ?? todayString.slice(0, 7) + '-01',
    { month: 'long', year: 'numeric' },
  )

  return (
    <section
      className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8"
      aria-labelledby="mood-analytics-heading"
    >
      <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
            Your patterns
          </p>
          <h2 id="mood-analytics-heading" className="mt-2 font-display text-3xl text-ink">
            Mood insights
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft">
            A gentle view of what you’ve recorded, never a diagnosis.
          </p>
        </div>
        <p className="text-xs font-medium text-ink-soft">
          Last 7 days · {monthLabel}
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-3 rounded-2xl bg-paper p-5 text-sm text-ink-soft" role="status" aria-live="polite">
          <LoaderCircle size={18} className="animate-spin text-forest" />
          Gathering your check-in patterns…
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm leading-6 text-[#8a4435]">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setReloadCount((count) => count + 1)}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : analytics ? (
        <div className="space-y-7">
          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-2xl bg-paper p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Weekly average mood
              </p>
              <p className="mt-2 font-display text-3xl text-forest">
                {analytics.weekly.averageMoodScore === null ? '—' : `${analytics.weekly.averageMoodScore.toFixed(1)} / 5`}
              </p>
              <p className="mt-1 text-xs text-ink-soft">Mood-level average from recorded check-ins</p>
            </article>
            <article className="rounded-2xl bg-paper p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Monthly average mood
              </p>
              <p className="mt-2 font-display text-3xl text-forest">
                {analytics.monthly.averageMoodScore === null ? '—' : `${analytics.monthly.averageMoodScore.toFixed(1)} / 5`}
              </p>
              <p className="mt-1 text-xs text-ink-soft">Mood-level average from recorded check-ins</p>
            </article>
            <article className="rounded-2xl bg-paper p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Weekly average intensity
              </p>
              <p className="mt-2 font-display text-3xl text-forest">
                {formatAverageIntensity(analytics.weekly.averageIntensity)}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                From {analytics.weekly.checkInCount} {analytics.weekly.checkInCount === 1 ? 'check-in' : 'check-ins'} in the last 7 days
              </p>
            </article>
            <article className="rounded-2xl bg-paper p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
                Monthly average intensity
              </p>
              <p className="mt-2 font-display text-3xl text-forest">
                {formatAverageIntensity(analytics.monthly.averageIntensity)}
              </p>
              <p className="mt-1 text-xs text-ink-soft">
                From {analytics.monthly.checkInCount} {analytics.monthly.checkInCount === 1 ? 'check-in' : 'check-ins'} in {monthLabel}
              </p>
            </article>
          </div>

          <div className="rounded-2xl bg-sage-light/70 p-4">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest">
              Weekly mood summary
            </p>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              {analytics.weekly.checkInCount === 0
                ? 'No check-ins were recorded in the last 7 days. Your summary will appear whenever you choose to check in.'
                : analytics.weekly.averageMoodScore === null
                  ? `You recorded ${analytics.weekly.checkInCount} ${analytics.weekly.checkInCount === 1 ? 'check-in' : 'check-ins'} in the last 7 days.`
                  : `You recorded ${analytics.weekly.checkInCount} ${analytics.weekly.checkInCount === 1 ? 'check-in' : 'check-ins'} in the last 7 days, with an average mood score of ${analytics.weekly.averageMoodScore.toFixed(1)} / 5.`}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <MoodComparison
              label="Week-over-week mood"
              current={analytics.weekly}
              previous={analytics.weekly.previousPeriod}
              currentPeriod="Last 7 days"
              previousPeriod="Prior 7 days"
            />
            <MoodComparison
              label="Month-over-month mood"
              current={analytics.monthly}
              previous={analytics.monthly.previousPeriod}
              currentPeriod="This month to date"
              previousPeriod="Comparable days last month"
            />
            <article className="rounded-2xl bg-paper p-5 sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Check-in consistency</p>
              <p className="mt-2 font-display text-3xl text-forest">{analytics.weekly.checkInCount === 0 ? '—' : `${analytics.weekly.consistencyPercent}%`}</p>
              <p className="mt-1 text-xs text-ink-soft">
                {analytics.weekly.checkInCount === 0
                  ? 'Check-ins are optional; add one whenever it feels right.'
                  : `${analytics.weekly.checkInCount} recorded ${analytics.weekly.checkInCount === 1 ? 'check-in' : 'check-ins'} across 7 days`}
              </p>
            </article>
          </div>

          <WeeklyMoodChart analytics={analytics} />
          <MonthlyMoodChart analytics={analytics} />
          {analytics.monthly.checkInCount === 0 && (
            <div className="rounded-2xl border border-dashed border-ink/15 bg-paper/50 p-6 text-center">
              <p className="font-semibold text-ink">Your analytics will grow with your check-ins.</p>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                There isn’t enough data for monthly patterns yet. Your weekly chart shows all seven days without check-ins.
              </p>
            </div>
          )}
          <div className="grid gap-7 border-t border-ink/5 pt-7 lg:grid-cols-2">
            <MoodDistribution analytics={analytics} />
            <EmotionTrends analytics={analytics} />
          </div>
          {analytics.monthly.checkInCount > 0 && (
            <>
              {analytics.monthly.mostFrequentMoods.length > 0 && (
                <p className="text-sm text-ink-soft">
                  Most frequently selected this month:{' '}
                  <span className="font-semibold text-forest">
                    {analytics.monthly.mostFrequentMoods
                      .map((mood) => MOOD_LABELS[mood])
                      .join(' and ')}
                  </span>
                </p>
              )}
            </>
          )}

          <div className="border-t border-ink/5 pt-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-forest">
              Personal observations
            </p>
            <PersonalInsights analytics={analytics} />
          </div>
        </div>
      ) : null}
    </section>
  )
}

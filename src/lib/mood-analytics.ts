import type { EmotionTag, MoodValue } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'
import { getLocalDateString, shiftDateString } from './mood-check-ins'

export const MOOD_SCALE: readonly MoodValue[] = [
  'very_low',
  'low',
  'okay',
  'good',
  'great',
]

export const MOOD_LABELS: Record<MoodValue, string> = {
  very_low: 'Very low',
  low: 'Low',
  okay: 'Okay',
  good: 'Good',
  great: 'Great',
}

export const MOOD_COLORS: Record<MoodValue, string> = {
  very_low: '#b87568',
  low: '#d49a7f',
  okay: '#c9bd91',
  good: '#83a68e',
  great: '#477a61',
}

export type MoodAnalyticsEntry = {
  check_in_date: string
  mood: MoodValue
  intensity: number
  emotion_tags: EmotionTag[]
}

export type DailyMoodPoint = {
  date: string
  weekday: string
  mood: MoodValue | null
  intensity: number | null
}

export type EmotionFrequency = {
  tag: EmotionTag
  count: number
}

export type MoodPeriodSummary = {
  startDate: string
  endDate: string
  checkInCount: number
  averageIntensity: number | null
  averageMoodScore: number | null
  moodCounts: Record<MoodValue, number>
  emotions: EmotionFrequency[]
}

export type MoodAnalytics = {
  weekly: {
    days: DailyMoodPoint[]
    checkInCount: number
    averageIntensity: number | null
    averageMoodScore: number | null
    consistencyPercent: number
    previousPeriod: MoodPeriodSummary
  }
  monthly: MoodPeriodSummary & {
    mostFrequentMoods: MoodValue[]
    previousPeriod: MoodPeriodSummary
    dailyTrend: DailyMoodPoint[]
  }
}

function dateFromLocalDate(dateString: string) {
  const [year, month, day] = dateString.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function shiftLocalDate(dateString: string, days: number) {
  return shiftDateString(dateString, days)
}

function averageIntensity(entries: MoodAnalyticsEntry[]) {
  if (entries.length === 0) return null
  return entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
}

function averageMoodScore(entries: MoodAnalyticsEntry[]) {
  if (entries.length === 0) return null
  return entries.reduce((sum, entry) => sum + getMoodScalePosition(entry.mood), 0) / entries.length
}

function summarizePeriod(
  entries: MoodAnalyticsEntry[],
  startDate: string,
  endDate: string,
): MoodPeriodSummary {
  const moodCounts = Object.fromEntries(
    MOOD_SCALE.map((mood) => [mood, 0]),
  ) as Record<MoodValue, number>
  const emotionCounts = new Map<EmotionTag, number>()

  for (const entry of entries) {
    moodCounts[entry.mood] += 1
    for (const tag of entry.emotion_tags) {
      emotionCounts.set(tag, (emotionCounts.get(tag) ?? 0) + 1)
    }
  }

  return {
    startDate,
    endDate,
    checkInCount: entries.length,
    averageIntensity: averageIntensity(entries),
    averageMoodScore: averageMoodScore(entries),
    moodCounts,
    emotions: [...emotionCounts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((left, right) => right.count - left.count || left.tag.localeCompare(right.tag)),
  }
}

export function calculateMoodAnalytics(
  entries: MoodAnalyticsEntry[],
  today = getLocalDateString(),
): MoodAnalytics {
  const monthStart = `${today.slice(0, 7)}-01`
  const previousMonthLastDate = shiftLocalDate(monthStart, -1)
  const previousMonthStart = `${previousMonthLastDate.slice(0, 7)}-01`
  const previousMonthDays = Number(previousMonthLastDate.slice(-2))
  const previousMonthEnd = shiftLocalDate(
    previousMonthStart,
    Math.min(Number(today.slice(-2)) - 1, previousMonthDays - 1),
  )
  const weekStart = shiftLocalDate(today, -6)
  const previousWeekEnd = shiftLocalDate(today, -7)
  const previousWeekStart = shiftLocalDate(today, -13)
  const between = (startDate: string, endDate: string) =>
    entries.filter((entry) => entry.check_in_date >= startDate && entry.check_in_date <= endDate)
  const monthlyEntries = between(monthStart, today)
  const previousMonthEntries = between(previousMonthStart, previousMonthEnd)
  const weeklyEntries = between(weekStart, today)
  const previousWeekEntries = between(previousWeekStart, previousWeekEnd)
  const entriesByDate = new Map(
    weeklyEntries.map((entry) => [entry.check_in_date, entry]),
  )
  const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = shiftLocalDate(today, index - 6)
    const entry = entriesByDate.get(date)
    return {
      date,
      weekday: weekdayFormatter.format(dateFromLocalDate(date)),
      mood: entry?.mood ?? null,
      intensity: entry?.intensity ?? null,
    }
  })

  const monthly = summarizePeriod(monthlyEntries, monthStart, today)
  const monthlyEntriesByDate = new Map(
    monthlyEntries.map((entry) => [entry.check_in_date, entry]),
  )
  const monthDayCount = Number(today.slice(-2))
  const dailyTrend = Array.from({ length: monthDayCount }, (_, index) => {
    const date = shiftLocalDate(monthStart, index)
    const entry = monthlyEntriesByDate.get(date)
    return {
      date,
      weekday: weekdayFormatter.format(dateFromLocalDate(date)),
      mood: entry?.mood ?? null,
      intensity: entry?.intensity ?? null,
    }
  })
  const maxMoodCount = Math.max(...Object.values(monthly.moodCounts))
  const mostFrequentMoods =
    maxMoodCount > 0
      ? MOOD_SCALE.filter((mood) => monthly.moodCounts[mood] === maxMoodCount)
      : []
  const daysWithCheckIns = new Set(weeklyEntries.map((entry) => entry.check_in_date)).size

  return {
    weekly: {
      days,
      checkInCount: weeklyEntries.length,
      averageIntensity: averageIntensity(weeklyEntries),
      averageMoodScore: averageMoodScore(weeklyEntries),
      consistencyPercent: Math.round((daysWithCheckIns / 7) * 100),
      previousPeriod: summarizePeriod(
        previousWeekEntries,
        previousWeekStart,
        previousWeekEnd,
      ),
    },
    monthly: {
      ...monthly,
      mostFrequentMoods,
      previousPeriod: summarizePeriod(
        previousMonthEntries,
        previousMonthStart,
        previousMonthEnd,
      ),
      dailyTrend,
    },
  }
}

export async function loadMoodAnalytics(userId: string, today = getLocalDateString()) {
  if (!supabase) {
    throw new Error(
      supabaseConfigurationError ??
        'Mood analytics are unavailable because Supabase is not configured.',
    )
  }

  const localWeekStart = shiftLocalDate(today, -6)
  const monthStart = `${today.slice(0, 7)}-01`
  const previousMonthStart = `${shiftLocalDate(monthStart, -1).slice(0, 7)}-01`
  const previousWeekStart = shiftLocalDate(today, -13)
  const startDate = [localWeekStart, previousMonthStart, previousWeekStart].sort()[0]
  const { data, error } = await supabase
    .from('mood_check_ins')
    .select('check_in_date, mood, intensity, emotion_tags')
    .eq('user_id', userId)
    .gte('check_in_date', startDate)
    .lte('check_in_date', today)
    .order('check_in_date', { ascending: true })

  if (error) throw error
  return calculateMoodAnalytics(data ?? [], today)
}

export function formatAverageIntensity(value: number | null) {
  return value === null ? '—' : `${value.toFixed(1)} / 5`
}

export function formatAnalyticsDate(dateString: string, options: Intl.DateTimeFormatOptions) {
  const date = dateFromLocalDate(dateString)
  return new Intl.DateTimeFormat(undefined, options).format(date)
}

export function getMoodScalePosition(mood: MoodValue) {
  return MOOD_SCALE.indexOf(mood) + 1
}

import type { EmotionTag, MoodValue } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'
import { getLocalDateString } from './mood-check-ins'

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

export type MoodAnalytics = {
  weekly: {
    days: DailyMoodPoint[]
    checkInCount: number
    averageIntensity: number | null
  }
  monthly: {
    startDate: string
    endDate: string
    checkInCount: number
    moodCounts: Record<MoodValue, number>
    averageIntensity: number | null
    mostFrequentMoods: MoodValue[]
    emotions: EmotionFrequency[]
  }
}

function dateFromLocalDate(dateString: string) {
  const [year, month, day] = dateString.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

function shiftLocalDate(dateString: string, days: number) {
  const date = dateFromLocalDate(dateString)
  date.setDate(date.getDate() + days)
  return getLocalDateString(date)
}

function averageIntensity(entries: MoodAnalyticsEntry[]) {
  if (entries.length === 0) return null
  return entries.reduce((sum, entry) => sum + entry.intensity, 0) / entries.length
}

export function calculateMoodAnalytics(
  entries: MoodAnalyticsEntry[],
  today = getLocalDateString(),
): MoodAnalytics {
  const todayDate = dateFromLocalDate(today)
  const monthStartDate = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    1,
    12,
  )
  const monthStart = getLocalDateString(monthStartDate)
  const weekStart = shiftLocalDate(today, -6)
  const monthlyEntries = entries.filter(
    (entry) => entry.check_in_date >= monthStart && entry.check_in_date <= today,
  )
  const weeklyEntries = entries.filter(
    (entry) => entry.check_in_date >= weekStart && entry.check_in_date <= today,
  )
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

  const moodCounts = Object.fromEntries(
    MOOD_SCALE.map((mood) => [mood, 0]),
  ) as Record<MoodValue, number>
  const emotionCounts = new Map<EmotionTag, number>()

  for (const entry of monthlyEntries) {
    moodCounts[entry.mood] += 1
    for (const tag of entry.emotion_tags) {
      emotionCounts.set(tag, (emotionCounts.get(tag) ?? 0) + 1)
    }
  }

  const maxMoodCount = Math.max(...Object.values(moodCounts))
  const mostFrequentMoods =
    maxMoodCount > 0
      ? MOOD_SCALE.filter((mood) => moodCounts[mood] === maxMoodCount)
      : []

  return {
    weekly: {
      days,
      checkInCount: weeklyEntries.length,
      averageIntensity: averageIntensity(weeklyEntries),
    },
    monthly: {
      startDate: monthStart,
      endDate: today,
      checkInCount: monthlyEntries.length,
      moodCounts,
      averageIntensity: averageIntensity(monthlyEntries),
      mostFrequentMoods,
      emotions: [...emotionCounts.entries()]
        .map(([tag, count]) => ({ tag, count }))
        .sort((left, right) => right.count - left.count || left.tag.localeCompare(right.tag)),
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

  const [year, month] = today.split('-')
  const localWeekStart = shiftLocalDate(today, -6)
  const monthStart = `${year}-${month}-01`
  const startDate = localWeekStart < monthStart ? localWeekStart : monthStart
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

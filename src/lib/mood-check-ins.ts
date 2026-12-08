import type { Database, EmotionTag, MoodValue } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'

export const MOOD_OPTIONS: { value: MoodValue; label: string; description: string }[] = [
  { value: 'very_low', label: 'Very low', description: 'Having a hard time' },
  { value: 'low', label: 'Low', description: 'A little off today' },
  { value: 'okay', label: 'Okay', description: 'Somewhere in between' },
  { value: 'good', label: 'Good', description: 'Feeling well' },
  { value: 'great', label: 'Great', description: 'Feeling really good' },
]

export const EMOTION_OPTIONS: { value: EmotionTag; label: string }[] = [
  { value: 'happy', label: 'Happy' },
  { value: 'calm', label: 'Calm' },
  { value: 'sad', label: 'Sad' },
  { value: 'anxious', label: 'Anxious' },
  { value: 'angry', label: 'Angry' },
  { value: 'tired', label: 'Tired' },
  { value: 'hopeful', label: 'Hopeful' },
  { value: 'lonely', label: 'Lonely' },
  { value: 'grateful', label: 'Grateful' },
  { value: 'overwhelmed', label: 'Overwhelmed' },
]

export const INTENSITY_OPTIONS = [
  { value: 1, label: 'A little' },
  { value: 2, label: 'A bit' },
  { value: 3, label: 'Moderately' },
  { value: 4, label: 'Strongly' },
  { value: 5, label: 'Very strongly' },
] as const

export const MAX_EMOTION_TAGS = 5
export const MAX_REFLECTION_LENGTH = 2000
export const MOOD_CHECK_INS_PAGE_SIZE = 30

export type MoodCheckIn =
  Database['public']['Tables']['mood_check_ins']['Row']

export type MoodCheckInDraft = {
  mood: MoodValue
  intensity: number
  emotion_tags: EmotionTag[]
  reflection: string | null
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigurationError ??
        'Mood check-ins are unavailable because Supabase is not configured.',
    )
  }

  return supabase
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function formatLocalDate(dateString: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString)
  if (!match) return dateString

  const [, yearText, monthText, dayText] = match
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  const localDate = new Date(year, month - 1, day, 12)

  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day
  ) {
    return dateString
  }

  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(localDate)
}

export async function loadMoodCheckIns(userId: string, beforeDate?: string) {
  const client = requireSupabase()
  let query = client
    .from('mood_check_ins')
    .select('*')
    .eq('user_id', userId)

  if (beforeDate) query = query.lt('check_in_date', beforeDate)

  const { data, error } = await query
    .order('check_in_date', { ascending: false })
    .range(0, MOOD_CHECK_INS_PAGE_SIZE - 1)

  if (error) throw error

  const entries = data ?? []
  return {
    entries,
    hasMore: entries.length === MOOD_CHECK_INS_PAGE_SIZE,
  }
}

export async function saveMoodCheckIn(
  checkInDate: string,
  draft: MoodCheckInDraft,
) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('mood_check_ins')
    .insert({
      check_in_date: checkInDate,
      mood: draft.mood,
      intensity: draft.intensity,
      emotion_tags: draft.emotion_tags,
      reflection: draft.reflection,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export function isDuplicateMoodCheckInError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  )
}

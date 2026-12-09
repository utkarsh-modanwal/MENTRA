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
  { value: 'stressed', label: 'Stressed' },
  { value: 'motivated', label: 'Motivated' },
  { value: 'confused', label: 'Confused' },
  { value: 'excited', label: 'Excited' },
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

export function getDateStringInTimezone(
  date: Date,
  timezone: string,
) {
  const parts = new Map(
    new Intl.DateTimeFormat('en', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  )
  const year = parts.get('year')
  const month = parts.get('month')
  const day = parts.get('day')
  if (!year || !month || !day) {
    throw new Error('The local check-in date could not be calculated.')
  }
  return `${year}-${month}-${day}`
}

export function shiftDateString(dateString: string, days: number) {
  const [year, month, day] = dateString.split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day + days, 12))
  return [
    shifted.getUTCFullYear(),
    String(shifted.getUTCMonth() + 1).padStart(2, '0'),
    String(shifted.getUTCDate()).padStart(2, '0'),
  ].join('-')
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

export type MoodCheckInQuery = {
  beforeDate?: string
  fromDate?: string
  toDate?: string
  pageSize?: number
}

export async function loadMoodCheckIns(
  userId: string,
  {
    beforeDate,
    fromDate,
    toDate,
    pageSize = MOOD_CHECK_INS_PAGE_SIZE,
  }: MoodCheckInQuery = {},
) {
  const client = requireSupabase()
  let query = client
    .from('mood_check_ins')
    .select('*')
    .eq('user_id', userId)

  if (beforeDate) query = query.lt('check_in_date', beforeDate)
  if (fromDate) query = query.gte('check_in_date', fromDate)
  if (toDate) query = query.lte('check_in_date', toDate)

  const { data, error } = await query
    .order('check_in_date', { ascending: false })
    .order('id', { ascending: true })
    .range(0, pageSize - 1)

  if (error) throw error

  const entries = data ?? []
  return {
    entries,
    hasMore: entries.length === pageSize,
  }
}

export async function countMoodCheckIns(userId: string) {
  const { count, error } = await requireSupabase()
    .from('mood_check_ins')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)

  if (error) throw error
  return count ?? 0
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

export async function updateMoodCheckIn(
  userId: string,
  checkInId: string,
  draft: MoodCheckInDraft,
) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('mood_check_ins')
    .update({
      mood: draft.mood,
      intensity: draft.intensity,
      emotion_tags: draft.emotion_tags,
      reflection: draft.reflection,
    })
    .eq('user_id', userId)
    .eq('id', checkInId)
    .select('*')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('This check-in could not be found or updated.')
  return data
}

export async function deleteMoodCheckIn(userId: string, checkInId: string) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('mood_check_ins')
    .delete()
    .eq('user_id', userId)
    .eq('id', checkInId)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('This check-in could not be found or deleted.')
}

export function isDuplicateMoodCheckInError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === '23505'
  )
}

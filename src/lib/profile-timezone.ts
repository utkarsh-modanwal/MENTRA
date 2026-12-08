import type { Database } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'

export type ProfileTimezoneData = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'full_name' | 'email' | 'timezone'
>

export function getBrowserTimezone() {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  if (!timezone) {
    throw new Error('Your browser did not provide a timezone. Check your device date and time settings.')
  }
  return timezone
}

export async function syncProfileTimezone(
  userId: string,
  profile: ProfileTimezoneData,
) {
  const timezone = getBrowserTimezone()
  if (profile.timezone === timezone) return profile
  if (!supabase) {
    throw new Error(
      supabaseConfigurationError ??
        'Your timezone could not be saved because Supabase is unavailable.',
    )
  }

  const { data, error } = await supabase
    .from('profiles')
    .update({ timezone })
    .eq('id', userId)
    .select('full_name, email, timezone')
    .maybeSingle()

  if (error) throw error
  if (!data) {
    throw new Error('Your profile timezone could not be saved. Reload your profile and try again.')
  }
  return data
}

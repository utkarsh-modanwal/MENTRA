import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

const missingVariables = [
  !supabaseUrl && 'VITE_SUPABASE_URL',
  !supabaseAnonKey && 'VITE_SUPABASE_ANON_KEY',
].filter((variable): variable is string => Boolean(variable))

let client: SupabaseClient<Database> | null = null
let configurationError: string | null = missingVariables.length
  ? `Authentication is unavailable. Set ${missingVariables.join(' and ')} in your local .env.local file, then restart Vite.`
  : null

if (supabaseUrl && supabaseAnonKey) {
  try {
    client = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  } catch (error: unknown) {
    const detail =
      error instanceof Error ? ` ${error.message}` : ' Check your local environment settings.'
    configurationError = `Authentication is unavailable because the Supabase URL or public key is invalid.${detail}`
  }
}

export const supabase = client
export const supabaseConfigurationError = configurationError

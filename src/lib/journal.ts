import type { Database } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'

export type JournalEntry =
  Database['public']['Tables']['journal_entries']['Row']

export type JournalDraft = Pick<JournalEntry, 'title' | 'content'>

export const JOURNAL_PAGE_SIZE = 30

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigurationError ??
        'Your journal is unavailable because Supabase is not configured.',
    )
  }
  return supabase
}

export async function loadJournalEntries(
  userId: string,
  options: {
    search?: string
    ascending?: boolean
    offset?: number
    pageSize?: number
  } = {},
) {
  const client = requireSupabase()
  let query = client
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: options.ascending ?? false })
    .order('id', { ascending: true })

  const search = options.search?.trim()
  if (search) {
    const escaped = search.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    const value = `"*${escaped}*"`
    query = query.or(`title.ilike.${value},content.ilike.${value}`)
  }

  const offset = options.offset ?? 0
  const pageSize = options.pageSize ?? JOURNAL_PAGE_SIZE
  const { data, error } = await query.range(
    offset,
    offset + pageSize - 1,
  )

  if (error) throw error
  const entries = data ?? []
  return {
    entries,
    hasMore: entries.length === pageSize,
  }
}

export async function createJournalEntry(userId: string, draft: JournalDraft) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('journal_entries')
    .insert({
      title: draft.title.trim(),
      content: draft.content.trim(),
    })
    .select('*')
    .single()

  if (error) throw error
  if (data.user_id !== userId) {
    throw new Error('The saved journal entry did not match the signed-in account.')
  }
  return data
}

export async function updateJournalEntry(
  userId: string,
  entryId: string,
  draft: JournalDraft,
) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('journal_entries')
    .update({
      title: draft.title.trim(),
      content: draft.content.trim(),
    })
    .eq('user_id', userId)
    .eq('id', entryId)
    .select('*')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('This journal entry could not be found or updated.')
  return data
}

export async function deleteJournalEntry(userId: string, entryId: string) {
  const client = requireSupabase()
  const { data, error } = await client
    .from('journal_entries')
    .delete()
    .eq('user_id', userId)
    .eq('id', entryId)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error('This journal entry could not be found or deleted.')
}

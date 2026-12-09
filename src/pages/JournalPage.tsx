import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, LoaderCircle, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import type { DashboardOutletContext } from '../components/layout/DashboardLayout'
import { SectionHeading } from '../components/ui/SectionHeading'
import { useAuth } from '../auth/AuthContext'
import { getAuthErrorMessage } from '../lib/auth-errors'
import { getBrowserTimezone } from '../lib/profile-timezone'
import {
  createJournalEntry,
  deleteJournalEntry,
  JOURNAL_PAGE_SIZE,
  loadJournalEntries,
  type JournalEntry,
  updateJournalEntry,
} from '../lib/journal'

const TITLE_MAX_LENGTH = 160
const CONTENT_MAX_LENGTH = 20000

function formatEntryDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: timezone,
  }).format(new Date(value))
}

export default function JournalPage() {
  const { user } = useAuth()
  const { profile } = useOutletContext<DashboardOutletContext>()
  const timezone = profile?.timezone ?? getBrowserTimezone()
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingEntryId, setDeletingEntryId] = useState<string | null>(null)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [offset, setOffset] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [searchDelay, setSearchDelay] = useState(search)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setSearchDelay(search.trim()), 250)
    return () => window.clearTimeout(timeoutId)
  }, [search])

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError(null)
    setOffset(0)

    if (!user?.id) {
      setEntries([])
      setHasMore(false)
      setError('Your session is unavailable. Sign in again to view your journal.')
      setIsLoading(false)
      return
    }

    void loadJournalEntries(user.id, {
      search: searchDelay,
      ascending: sort === 'oldest',
    })
      .then(({ entries: loadedEntries, hasMore: moreAvailable }) => {
        if (!active) return
        setEntries(loadedEntries)
        setHasMore(moreAvailable)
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
  }, [user?.id, searchDelay, sort, reloadCount])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    const trimmedContent = content.trim()
    setFormError(null)
    setFeedback(null)

    if (!user?.id) {
      setFormError('Your session is unavailable. Sign in again before saving.')
      return
    }
    if (!trimmedTitle || trimmedTitle.length > TITLE_MAX_LENGTH) {
      setFormError(`Enter a title between 1 and ${TITLE_MAX_LENGTH} characters.`)
      return
    }
    if (!trimmedContent || trimmedContent.length > CONTENT_MAX_LENGTH) {
      setFormError(`Enter content between 1 and ${CONTENT_MAX_LENGTH} characters.`)
      return
    }

    setIsSaving(true)
    try {
      if (editingEntry) {
        await updateJournalEntry(user.id, editingEntry.id, {
          title: trimmedTitle,
          content: trimmedContent,
        })
        setFeedback('Your journal entry has been updated.')
      } else {
        await createJournalEntry(user.id, {
          title: trimmedTitle,
          content: trimmedContent,
        })
        setFeedback('Your journal entry has been saved.')
      }
      setTitle('')
      setContent('')
      setEditingEntry(null)
      setOffset(0)
      setReloadCount((count) => count + 1)
    } catch (saveError: unknown) {
      setFormError(getAuthErrorMessage(saveError))
    } finally {
      setIsSaving(false)
    }
  }

  function startEditing(entry: JournalEntry) {
    setEditingEntry(entry)
    setTitle(entry.title)
    setContent(entry.content)
    setFeedback(null)
    setError(null)
    setFormError(null)
    document.getElementById('journal-title')?.focus()
  }

  function cancelEditing() {
    setEditingEntry(null)
    setTitle('')
    setContent('')
    setError(null)
    setFormError(null)
    setFeedback(null)
  }

  async function handleDelete(entry: JournalEntry) {
    if (!user?.id) {
      setError('Your session is unavailable. Sign in again before deleting.')
      return
    }
    if (!window.confirm(`Delete “${entry.title}”? This cannot be undone.`)) return

    setError(null)
    setFeedback(null)
    setDeletingEntryId(entry.id)
    try {
      await deleteJournalEntry(user.id, entry.id)
      setEntries((current) => current.filter((candidate) => candidate.id !== entry.id))
      if (editingEntry?.id === entry.id) {
        setEditingEntry(null)
        setTitle('')
        setContent('')
      }
      setFeedback('Your journal entry has been deleted.')
    } catch (deleteError: unknown) {
      setError(getAuthErrorMessage(deleteError))
    } finally {
      setDeletingEntryId(null)
    }
  }

  async function handleLoadMore() {
    if (!user?.id || isLoadingMore || !hasMore) return
    setIsLoadingMore(true)
    setError(null)
    const nextOffset = offset + JOURNAL_PAGE_SIZE
    try {
      const { entries: nextEntries, hasMore: moreAvailable } =
        await loadJournalEntries(user.id, {
          search: searchDelay,
          ascending: sort === 'oldest',
          offset: nextOffset,
        })
      setEntries((current) => [...current, ...nextEntries])
      setOffset(nextOffset)
      setHasMore(moreAvailable)
    } catch (loadError: unknown) {
      setError(getAuthErrorMessage(loadError))
    } finally {
      setIsLoadingMore(false)
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="A private space"
        title="Your journal"
        description="Write freely, revisit your thoughts, and keep every entry private to your account."
      />

      <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sage-light text-forest">
            {editingEntry ? <Pencil size={19} /> : <Plus size={20} />}
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
              {editingEntry ? 'Edit entry' : 'A moment for you'}
            </p>
            <h2 className="mt-1 font-display text-2xl text-ink">
              {editingEntry ? 'Update your reflection' : 'Write a journal entry'}
            </h2>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="journal-title" className="mb-2 block text-sm font-semibold text-ink">
              Title
            </label>
            <input
              id="journal-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={TITLE_MAX_LENGTH}
              required
              disabled={isSaving}
              placeholder="A thought to remember"
              className="min-h-12 w-full rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm text-ink outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10 disabled:opacity-60"
            />
          </div>
          <div>
            <label htmlFor="journal-content" className="mb-2 block text-sm font-semibold text-ink">
              Your reflection
            </label>
            <textarea
              id="journal-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={CONTENT_MAX_LENGTH}
              rows={8}
              required
              disabled={isSaving}
              placeholder="Write what is on your mind..."
              className="w-full resize-y rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm leading-6 text-ink outline-none focus:border-forest/50 focus:ring-4 focus:ring-forest/10 disabled:opacity-60"
            />
            <p className="mt-2 text-right text-xs text-ink-soft">
              {content.length} / {CONTENT_MAX_LENGTH}
            </p>
          </div>
          {formError && <p role="alert" className="rounded-2xl bg-[#fff3ef] p-4 text-sm text-[#8a4435]">{formError}</p>}
          {feedback && <p role="status" className="rounded-2xl bg-sage-light p-4 text-sm text-forest">{feedback}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark disabled:opacity-60"
            >
              {isSaving && <LoaderCircle size={16} className="animate-spin" />}
              {isSaving ? 'Saving…' : editingEntry ? 'Save changes' : 'Save entry'}
            </button>
            {editingEntry && (
              <button
                type="button"
                onClick={cancelEditing}
                disabled={isSaving}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-ink-soft hover:bg-paper"
              >
                <X size={15} /> Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">Your writing</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Previous entries</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(220px,1fr)_160px]">
            <label className="relative">
              <span className="sr-only">Search journal entries</span>
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft/70" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search entries"
                className="min-h-11 w-full rounded-xl border border-ink/10 bg-paper/70 pl-9 pr-3 text-sm outline-none focus:border-forest/50"
              />
            </label>
            <label className="sr-only" htmlFor="journal-sort">Sort entries</label>
            <select
              id="journal-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as 'newest' | 'oldest')}
              className="min-h-11 rounded-xl border border-ink/10 bg-paper/70 px-3 text-sm outline-none focus:border-forest/50"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
        {error && !isSaving && (
          <div role="alert" className="mb-5 rounded-2xl bg-[#fff3ef] p-4 text-sm text-[#8a4435]">
            {error}
            <button type="button" onClick={() => setReloadCount((count) => count + 1)} className="ml-2 font-semibold underline">Try again</button>
          </div>
        )}
        {isLoading ? (
          <div role="status" className="flex items-center gap-3 py-8 text-sm text-ink-soft">
            <LoaderCircle size={18} className="animate-spin text-forest" /> Loading your private entries…
          </div>
        ) : error && entries.length === 0 ? null : entries.length === 0 ? (
          <div className="rounded-2xl bg-paper p-8 text-center">
            <BookOpen size={24} className="mx-auto text-forest" />
            <p className="mt-3 font-semibold text-ink">
              {searchDelay ? 'No entries match your search.' : 'Your journal is ready when you are.'}
            </p>
            <p className="mt-1 text-sm leading-6 text-ink-soft">
              {searchDelay ? 'Try another word or clear your search.' : 'Your saved reflections will appear here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <article key={entry.id} className="rounded-2xl border border-ink/5 bg-paper/70 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="wrap-break-word font-display text-xl text-ink">{entry.title}</h3>
                    <time className="mt-1 block text-xs text-ink-soft" dateTime={entry.created_at}>
                      {formatEntryDate(entry.created_at, timezone)}
                      {entry.updated_at !== entry.created_at ? ' · Edited' : ''}
                    </time>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(entry)}
                      disabled={isSaving || deletingEntryId !== null}
                      aria-label={`Edit ${entry.title}`}
                      className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sage-light hover:text-forest disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(entry)}
                      disabled={isSaving || deletingEntryId !== null}
                      aria-label={deletingEntryId === entry.id ? `Deleting ${entry.title}` : `Delete ${entry.title}`}
                      className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-[#fff3ef] hover:text-[#8a4435] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {deletingEntryId === entry.id ? <LoaderCircle size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </div>
                </div>
                <p className="mt-4 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-ink-soft">
                  {entry.content}
                </p>
              </article>
            ))}
          </div>
        )}
        {hasMore && !isLoading && (
          <button
            type="button"
            onClick={() => void handleLoadMore()}
            disabled={isLoadingMore}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest hover:bg-sage-light disabled:opacity-60"
          >
            {isLoadingMore && <LoaderCircle size={16} className="animate-spin" />}
            {isLoadingMore ? 'Loading…' : 'Load more entries'}
          </button>
        )}
      </section>
    </div>
  )
}

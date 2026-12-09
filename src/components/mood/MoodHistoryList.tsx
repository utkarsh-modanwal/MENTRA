import { LoaderCircle, Pencil, Trash2 } from 'lucide-react'
import {
  EMOTION_OPTIONS,
  formatLocalDate,
  INTENSITY_OPTIONS,
  MOOD_OPTIONS,
  type MoodCheckIn,
} from '../../lib/mood-check-ins'

type MoodHistoryListProps = {
  entries: MoodCheckIn[]
  isLoading: boolean
  isLoadingMore: boolean
  hasMore: boolean
  error: string | null
  timezone: string
  onRetry: () => void
  onLoadMore: () => void
  onEdit?: (entry: MoodCheckIn) => void
  onDelete?: (entry: MoodCheckIn) => void
}

function groupByLocalDate(entries: MoodCheckIn[]) {
  const groups = new Map<string, MoodCheckIn[]>()
  for (const entry of entries) {
    const group = groups.get(entry.check_in_date) ?? []
    group.push(entry)
    groups.set(entry.check_in_date, group)
  }
  return groups
}

export function MoodHistoryList({
  entries,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  timezone,
  onRetry,
  onLoadMore,
  onEdit,
  onDelete,
}: MoodHistoryListProps) {
  const groups = groupByLocalDate(entries)

  return (
    <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
          Your reflections
        </p>
        <h2 className="mt-2 font-display text-3xl text-ink">Previous check-ins</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          A private record of the moments you’ve taken to check in.
        </p>
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-2xl bg-[#fff3ef] p-4 text-sm leading-6 text-[#8a4435]">
          <p>{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      )}

      {isLoading && entries.length === 0 ? (
        <div className="flex items-center gap-3 py-5 text-sm text-ink-soft" role="status">
          <LoaderCircle size={18} className="animate-spin text-forest" />
          Loading your check-ins…
        </div>
      ) : entries.length === 0 && !error ? (
        <p className="rounded-2xl bg-paper p-5 text-sm leading-6 text-ink-soft">
          Your check-ins will appear here. Take a moment above whenever you’re ready.
        </p>
      ) : (
        <div className="space-y-5">
          {[...groups.entries()].map(([date, dateEntries]) => (
            <section key={date} aria-labelledby={`mood-date-${date}`}>
              <h3 id={`mood-date-${date}`} className="mb-3 text-sm font-semibold text-ink">
                <time dateTime={date}>{formatLocalDate(date)}</time>
              </h3>
              <div className="space-y-3">
                {dateEntries.map((entry) => {
                  const moodLabel =
                    MOOD_OPTIONS.find((option) => option.value === entry.mood)?.label ??
                    entry.mood
                  const intensityLabel =
                    INTENSITY_OPTIONS.find((option) => option.value === entry.intensity)?.label ??
                    `${entry.intensity} of 5`
                  const emotionLabels = entry.emotion_tags
                    .map(
                      (tag) =>
                        EMOTION_OPTIONS.find((option) => option.value === tag)?.label ?? tag,
                    )

                  return (
                    <article
                      key={entry.id}
                      className="rounded-2xl border border-ink/5 bg-paper/70 p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-ink">{moodLabel}</p>
                          <time className="mt-1 block text-xs text-ink-soft" dateTime={entry.created_at}>
                            {new Intl.DateTimeFormat(undefined, {
                              hour: 'numeric',
                              minute: '2-digit',
                              timeZone: timezone,
                            }).format(new Date(entry.created_at))}
                          </time>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="text-xs text-ink-soft">
                            Intensity {entry.intensity}/5 · {intensityLabel}
                          </p>
                          {onEdit && (
                            <button
                              type="button"
                              onClick={() => onEdit(entry)}
                              aria-label={`Edit ${moodLabel} check-in from ${formatLocalDate(date)}`}
                              className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sage-light hover:text-forest"
                            >
                              <Pencil size={15} />
                            </button>
                          )}
                          {onDelete && (
                            <button
                              type="button"
                              onClick={() => onDelete(entry)}
                              aria-label={`Delete ${moodLabel} check-in from ${formatLocalDate(date)}`}
                              className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-[#fff3ef] hover:text-[#8a4435]"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                      {emotionLabels.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Emotions">
                          {emotionLabels.map((label) => (
                            <li
                              key={label}
                              className="rounded-full bg-white px-3 py-1 text-xs font-medium text-forest"
                            >
                              {label}
                            </li>
                          ))}
                        </ul>
                      )}
                      {entry.reflection && (
                        <p className="mt-4 whitespace-pre-wrap wrap-break-word text-sm leading-6 text-ink-soft">
                          {entry.reflection}
                        </p>
                      )}
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={isLoadingMore}
          className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest transition-colors hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoadingMore && <LoaderCircle size={16} className="animate-spin" />}
          {isLoadingMore ? 'Loading…' : 'Load earlier check-ins'}
        </button>
      )}
    </section>
  )
}

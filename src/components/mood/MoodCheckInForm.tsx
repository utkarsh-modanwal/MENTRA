import { useState, type FormEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import type { EmotionTag, MoodValue } from '../../lib/database.types'
import {
  EMOTION_OPTIONS,
  INTENSITY_OPTIONS,
  isDuplicateMoodCheckInError,
  MAX_EMOTION_TAGS,
  MAX_REFLECTION_LENGTH,
  MOOD_OPTIONS,
  type MoodCheckIn,
  type MoodCheckInDraft,
} from '../../lib/mood-check-ins'
import { getAuthErrorMessage } from '../../lib/auth-errors'

type MoodCheckInFormProps = {
  today: string
  existingToday: MoodCheckIn | null
  isCheckingToday: boolean
  timezoneError: string | null
  onSave: (draft: MoodCheckInDraft) => Promise<MoodCheckIn>
}

export function MoodCheckInForm({
  today,
  existingToday,
  isCheckingToday,
  timezoneError,
  onSave,
}: MoodCheckInFormProps) {
  const [mood, setMood] = useState<MoodValue | null>(null)
  const [intensity, setIntensity] = useState<number | null>(null)
  const [emotionTags, setEmotionTags] = useState<EmotionTag[]>([])
  const [reflection, setReflection] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  function toggleEmotion(tag: EmotionTag) {
    setEmotionTags((current) => {
      if (current.includes(tag)) return current.filter((value) => value !== tag)
      if (current.length >= MAX_EMOTION_TAGS) return current
      return [...current, tag]
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    if (!mood || intensity === null) return

    setIsSaving(true)
    try {
      await onSave({
        mood,
        intensity,
        emotion_tags: emotionTags,
        reflection: reflection.trim() || null,
      })
    } catch (error: unknown) {
      setErrorMessage(
        isDuplicateMoodCheckInError(error)
          ? 'You already have a check-in for today. It is shown in your history.'
          : getAuthErrorMessage(error),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <section className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8">
      <div className="mb-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
          Daily check-in
        </p>
        <h2 className="mt-2 font-display text-3xl text-ink">How are you feeling today?</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          A moment to notice what is here. There is no right answer.
        </p>
      </div>

      {timezoneError ? (
        <p role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm leading-6 text-[#8a4435]">
          Your local timezone could not be verified, so check-ins are unavailable. {timezoneError}
        </p>
      ) : isCheckingToday ? (
        <div className="flex items-center gap-3 rounded-2xl bg-paper p-5 text-sm text-ink-soft" role="status">
          <LoaderCircle size={18} className="animate-spin text-forest" />
          Checking whether you have already checked in today…
        </div>
      ) : existingToday ? (
        <div className="rounded-2xl bg-sage-light p-5" role="status" aria-live="polite">
          <p className="font-semibold text-forest">You’ve checked in today.</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">
            Your {MOOD_OPTIONS.find((option) => option.value === existingToday.mood)?.label.toLowerCase() ?? 'mood'} check-in is saved in your history. You can return tomorrow for another.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-7">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">Choose a mood</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5" role="radiogroup" aria-label="Mood">
              {MOOD_OPTIONS.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name="mood"
                    value={option.value}
                    checked={mood === option.value}
                    onChange={() => setMood(option.value)}
                    required
                    disabled={isSaving}
                  />
                  <span className="block h-full rounded-2xl border border-ink/10 bg-paper/70 p-4 transition hover:border-forest/30 peer-checked:border-forest peer-checked:bg-sage-light peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
                    <span className="block text-sm font-semibold text-ink">{option.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-ink-soft">{option.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-ink">How strongly do you feel it?</legend>
            <p className="mb-3 text-xs text-ink-soft">Choose an intensity from 1 to 5.</p>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Mood intensity">
              {INTENSITY_OPTIONS.map((option) => (
                <label key={option.value} className="cursor-pointer text-center">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name="intensity"
                    value={option.value}
                    checked={intensity === option.value}
                    onChange={() => setIntensity(option.value)}
                    required
                    disabled={isSaving}
                  />
                  <span className="flex min-h-14 flex-col items-center justify-center rounded-xl border border-ink/10 bg-paper/70 px-1 py-2 transition hover:border-forest/30 peer-checked:border-forest peer-checked:bg-sage-light peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest">
                    <span className="text-sm font-bold text-ink">{option.value}</span>
                    <span className="mt-1 text-[10px] leading-4 text-ink-soft">{option.label}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 text-sm font-semibold text-ink">Any emotions alongside it?</legend>
            <p className="mb-3 text-xs text-ink-soft">
              Optional. Choose up to {MAX_EMOTION_TAGS}.
            </p>
            <div className="flex flex-wrap gap-2">
              {EMOTION_OPTIONS.map((option) => {
                const checked = emotionTags.includes(option.value)
                const limitReached = emotionTags.length >= MAX_EMOTION_TAGS
                return (
                  <label key={option.value} className="cursor-pointer">
                    <input
                      className="peer sr-only"
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleEmotion(option.value)}
                      disabled={isSaving || (!checked && limitReached)}
                    />
                    <span className="inline-flex min-h-10 items-center rounded-full border border-ink/10 bg-paper/70 px-4 text-sm text-ink-soft transition hover:border-forest/30 peer-checked:border-forest peer-checked:bg-sage-light peer-checked:font-semibold peer-checked:text-forest peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest peer-disabled:cursor-not-allowed peer-disabled:opacity-50">
                      {option.label}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="mood-reflection" className="mb-2 block text-sm font-semibold text-ink">
              A little reflection <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <textarea
              id="mood-reflection"
              name="reflection"
              value={reflection}
              onChange={(event) => setReflection(event.target.value)}
              maxLength={MAX_REFLECTION_LENGTH}
              rows={4}
              disabled={isSaving}
              placeholder="What might be contributing to how you feel?"
              className="w-full resize-y rounded-xl border border-ink/10 bg-paper/70 px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-forest/50 focus:ring-4 focus:ring-forest/10 disabled:cursor-not-allowed disabled:opacity-60"
            />
            <p className="mt-2 text-right text-xs text-ink-soft">
              {reflection.length} / {MAX_REFLECTION_LENGTH}
            </p>
          </div>

          {errorMessage && (
            <p role="alert" aria-live="polite" className="rounded-2xl bg-[#fff3ef] p-4 text-sm leading-6 text-[#8a4435]">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving || !mood || intensity === null}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-white transition-colors hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving && <LoaderCircle size={17} className="animate-spin" />}
            {isSaving ? 'Saving your check-in…' : 'Save today’s check-in'}
          </button>
          <p className="text-xs leading-5 text-ink-soft">
            Today’s date: <time dateTime={today}>{today}</time>
          </p>
        </form>
      )}
    </section>
  )
}

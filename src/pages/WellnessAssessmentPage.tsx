import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Footprints,
  HeartPulse,
  LoaderCircle,
  MoonStar,
  RotateCcw,
  Sparkles,
  UsersRound,
  Wind,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { SectionHeading } from '../components/ui/SectionHeading'
import { getAuthErrorMessage } from '../lib/auth-errors'
import {
  getWellnessActionPlan,
  getWellnessCategory,
  loadWellnessAssessments,
  saveWellnessAssessment,
  WELLNESS_ANSWER_OPTIONS,
  WELLNESS_QUESTIONS,
  type WellnessAction,
  type WellnessAssessment,
} from '../lib/wellness-assessments'

const actionIcons: Record<string, LucideIcon> = {
  breathing: Wind,
  journaling: BookOpen,
  breaks: RotateCcw,
  sleep: MoonStar,
  activity: Footprints,
  'trusted-person': UsersRound,
  'personal-time': Sparkles,
}

function formatAssessmentDate(value: string, includeTime = false) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    ...(includeTime ? { timeStyle: 'short' as const } : {}),
  }).format(new Date(value))
}

function getAnswerLabel(answer: number) {
  return WELLNESS_ANSWER_OPTIONS.find((option) => option.value === answer)?.label
    ?? 'Not recorded'
}

function ActionPlan({ actions }: { actions: WellnessAction[] }) {
  return (
    <section
      className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8"
      aria-labelledby="wellness-action-plan"
    >
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
        A few ideas for you
      </p>
      <h2 id="wellness-action-plan" className="mt-2 font-display text-3xl text-ink">
        Your personal action plan
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        These optional suggestions are based on the areas you selected. Choose only what feels useful to you.
      </p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {actions.map((action) => {
          const Icon = actionIcons[action.id] ?? HeartPulse
          return (
            <li key={action.id} className="rounded-2xl bg-paper p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-sage-light text-forest">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h3 className="mt-3 font-semibold text-ink">{action.title}</h3>
              <p className="mt-1 text-sm leading-6 text-ink-soft">{action.detail}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function AssessmentResult({
  assessment,
  onStartAgain,
}: {
  assessment: WellnessAssessment
  onStartAgain: () => void
}) {
  const category = getWellnessCategory(assessment.total_score)
  const actions = getWellnessActionPlan(assessment.answers)

  return (
    <div className="space-y-6">
      <section
        className="rounded-[28px] border border-forest/10 bg-white p-6 sm:p-8"
        aria-labelledby="assessment-result-heading"
      >
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest">
              <CheckCircle2 size={16} aria-hidden="true" /> Assessment complete
            </p>
            <h2 id="assessment-result-heading" className="mt-3 font-display text-3xl text-ink">
              {category.label}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
              {category.description}
            </p>
          </div>
          <p className="rounded-2xl bg-sage-light px-5 py-3 font-display text-3xl text-forest">
            {assessment.total_score}
            <span className="ml-1 text-base text-ink-soft">/ 30</span>
          </p>
        </div>

        <div className="mt-6">
          <div
            className="h-3 overflow-hidden rounded-full bg-paper-deep"
            role="meter"
            aria-label="Assessment score"
            aria-valuemin={0}
            aria-valuemax={30}
            aria-valuenow={assessment.total_score}
          >
            <div
              className="h-full rounded-full bg-forest transition-[width]"
              style={{ width: `${(assessment.total_score / 30) * 100}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-xs text-ink-soft">
            <span>0 · Positive wellbeing</span>
            <span>30 · More frequent indicators</span>
          </div>
        </div>

        <p className="mt-6 rounded-2xl bg-paper p-4 text-sm leading-6 text-ink-soft">
          This is a non-clinical self-awareness assessment, not a medical diagnosis or a substitute for professional care. The score reflects only your answers to these questions; it cannot determine a condition.
        </p>
        <button
          type="button"
          onClick={onStartAgain}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest hover:bg-sage-light"
        >
          <RotateCcw size={15} aria-hidden="true" /> Take another assessment
        </button>
      </section>
      <ActionPlan actions={actions} />
    </div>
  )
}

function AssessmentHistory({
  assessments,
}: {
  assessments: WellnessAssessment[]
}) {
  const chartAssessments = assessments.slice(0, 8).reverse()
  const previous = assessments[1]
  const latest = assessments[0]
  let comparison = 'Complete another assessment to compare your scores over time.'

  if (latest && previous) {
    const difference = latest.total_score - previous.total_score
    comparison = difference === 0
      ? 'Your latest score is the same as your previous assessment.'
      : `Your latest score is ${Math.abs(difference)} ${Math.abs(difference) === 1 ? 'point' : 'points'} ${difference > 0 ? 'higher' : 'lower'} than your previous assessment.`
  }

  return (
    <section
      className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8"
      aria-labelledby="assessment-history-heading"
    >
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-forest">
        Your past check-ins
      </p>
      <h2 id="assessment-history-heading" className="mt-2 font-display text-3xl text-ink">
        Assessment history
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        Compare your recorded scores over time. Changes are reflections of your answers, not a diagnosis.
      </p>

      {assessments.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-paper p-5 text-sm leading-6 text-ink-soft">
          Your completed assessments will appear here so you can review them over time.
        </p>
      ) : (
        <>
          {assessments.length > 1 && (
            <p className="mt-5 rounded-2xl bg-sage-light/70 p-4 text-sm leading-6 text-ink-soft">
              {comparison} Higher scores mean more frequent experiences were selected in this questionnaire.
            </p>
          )}

          <div className="mt-6 overflow-x-auto rounded-2xl bg-paper p-4">
            <p className="mb-4 text-sm font-semibold text-ink">Recent scores · out of 30</p>
            <ol className="flex min-w-max items-end gap-3" aria-label="Assessment scores over time">
              {chartAssessments.map((assessment) => (
                <li key={assessment.id} className="flex w-20 flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-forest">
                    {assessment.total_score}/30
                  </span>
                  <div
                    className="flex h-28 w-full items-end rounded-xl bg-white p-2"
                    role="img"
                    aria-label={`${formatAssessmentDate(assessment.created_at)}: score ${assessment.total_score} out of 30`}
                  >
                    <span
                      className="w-full rounded-lg bg-forest/80"
                      style={{
                        height: `${Math.max((assessment.total_score / 30) * 100, 4)}%`,
                      }}
                    />
                  </div>
                  <time className="text-center text-[11px] leading-4 text-ink-soft" dateTime={assessment.created_at}>
                    {formatAssessmentDate(assessment.created_at)}
                  </time>
                </li>
              ))}
            </ol>
          </div>

          <ol className="mt-5 space-y-3">
            {assessments.map((assessment) => {
              const category = getWellnessCategory(assessment.total_score)
              const actions = getWellnessActionPlan(assessment.answers)
              return (
                <li key={assessment.id} className="rounded-2xl bg-paper p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <time className="text-xs text-ink-soft" dateTime={assessment.created_at}>
                        {formatAssessmentDate(assessment.created_at, true)}
                      </time>
                      <p className="mt-1 font-semibold text-ink">{category.label}</p>
                    </div>
                    <p className="font-display text-2xl text-forest">
                      {assessment.total_score}
                      <span className="ml-1 text-sm text-ink-soft">/ 30</span>
                    </p>
                  </div>
                  <details className="mt-3 border-t border-ink/5 pt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-forest">
                      Review answers and suggestions
                    </summary>
                    <ol className="mt-4 space-y-3">
                      {WELLNESS_QUESTIONS.map((question, index) => (
                        <li key={question} className="text-sm leading-5 text-ink-soft">
                          <span className="font-medium text-ink">{index + 1}. {question}</span>
                          <span className="mt-1 block">{getAnswerLabel(assessment.answers[index])}</span>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-5 text-sm font-semibold text-ink">Suggested action plan</p>
                    <ul className="mt-2 space-y-2">
                      {actions.map((action) => (
                        <li key={action.id} className="text-sm leading-5 text-ink-soft">
                          <span className="font-medium text-forest">{action.title}:</span> {action.detail}
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </section>
  )
}

export default function WellnessAssessmentPage() {
  const { user } = useAuth()
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    Array(WELLNESS_QUESTIONS.length).fill(null),
  )
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [completedAssessment, setCompletedAssessment] =
    useState<WellnessAssessment | null>(null)
  const [assessments, setAssessments] = useState<WellnessAssessment[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [assessmentError, setAssessmentError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [historyReload, setHistoryReload] = useState(0)

  useEffect(() => {
    let active = true
    const userId = user?.id
    setAssessments([])
    setIsLoadingHistory(true)
    setHistoryError(null)

    if (!userId) {
      setHistoryError('Your session is unavailable. Sign in again to view assessments.')
      setIsLoadingHistory(false)
      return
    }

    void loadWellnessAssessments(userId)
      .then((entries) => {
        if (active) setAssessments(entries)
      })
      .catch((error: unknown) => {
        if (active) setHistoryError(getAuthErrorMessage(error))
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false)
      })

    return () => {
      active = false
    }
  }, [user?.id, historyReload])

  function chooseAnswer(value: number) {
    setAnswers((current) =>
      current.map((answer, index) => index === currentQuestion ? value : answer),
    )
    setAssessmentError(null)
  }

  async function completeAssessment() {
    if (!user?.id) {
      setAssessmentError('Your session is unavailable. Sign in again before saving this assessment.')
      return
    }

    const completedAnswers = answers.filter(
      (answer): answer is number => answer !== null,
    )
    if (completedAnswers.length !== WELLNESS_QUESTIONS.length) {
      setAssessmentError('Please answer all 10 questions before completing the assessment.')
      return
    }

    setIsSaving(true)
    setAssessmentError(null)
    try {
      const saved = await saveWellnessAssessment(
        user.id,
        completedAnswers,
      )
      setAssessments((current) => [
        saved,
        ...current.filter((assessment) => assessment.id !== saved.id),
      ])
      setCompletedAssessment(saved)
    } catch (error: unknown) {
      setAssessmentError(getAuthErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  function startAgain() {
    setAnswers(Array(WELLNESS_QUESTIONS.length).fill(null))
    setCurrentQuestion(0)
    setCompletedAssessment(null)
    setAssessmentError(null)
  }

  const selectedAnswer = answers[currentQuestion]
  const progress = ((currentQuestion + 1) / WELLNESS_QUESTIONS.length) * 100

  return (
    <div className="space-y-8">
      <SectionHeading
        eyebrow="A moment for yourself"
        title="Wellness assessment"
        description="A private, non-clinical self-awareness check-in to help you notice how things have been feeling lately."
      />

      {!completedAssessment ? (
        <section
          className="rounded-[28px] border border-ink/5 bg-white p-6 sm:p-8"
          aria-labelledby="assessment-question"
        >
          <div className="mb-6 flex items-center justify-between gap-4">
            <p className="text-sm font-semibold text-forest">
              Question {currentQuestion + 1} of {WELLNESS_QUESTIONS.length}
            </p>
            <span className="text-xs text-ink-soft">
              {Math.round(progress)}% complete
            </span>
          </div>
          <div
            className="mb-8 h-2 overflow-hidden rounded-full bg-paper-deep"
            role="progressbar"
            aria-label="Assessment progress"
            aria-valuemin={1}
            aria-valuemax={WELLNESS_QUESTIONS.length}
            aria-valuenow={currentQuestion + 1}
          >
            <div
              className="h-full rounded-full bg-forest transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>

          <fieldset>
            <legend id="assessment-question" className="max-w-3xl font-display text-2xl leading-snug text-ink sm:text-3xl">
              {WELLNESS_QUESTIONS[currentQuestion]}
            </legend>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {WELLNESS_ANSWER_OPTIONS.map((option) => (
                <label key={option.value} className="cursor-pointer">
                  <input
                    className="peer sr-only"
                    type="radio"
                    name={`wellness-question-${currentQuestion}`}
                    value={option.value}
                    checked={selectedAnswer === option.value}
                    onChange={() => chooseAnswer(option.value)}
                    disabled={isSaving}
                  />
                  <span className="flex min-h-14 items-center gap-3 rounded-2xl border border-ink/10 bg-paper/60 px-4 text-sm text-ink-soft transition-colors peer-checked:border-forest peer-checked:bg-sage-light peer-checked:font-semibold peer-checked:text-forest peer-focus-visible:outline-2 peer-focus-visible:outline-forest">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-forest">
                      {option.value}
                    </span>
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {currentQuestion === 9 && (
            <p className="mt-5 rounded-2xl bg-paper p-4 text-xs leading-5 text-ink-soft">
              This question is positively worded, so it is reverse-scored: more frequent time for yourself contributes fewer points.
            </p>
          )}

          {assessmentError && (
            <p role="alert" className="mt-5 rounded-2xl bg-[#fff3ef] p-4 text-sm leading-6 text-[#8a4435]">
              {assessmentError}
            </p>
          )}

          <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-ink/5 pt-5">
            <button
              type="button"
              onClick={() => setCurrentQuestion((current) => Math.max(0, current - 1))}
              disabled={currentQuestion === 0 || isSaving}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold text-forest hover:bg-sage-light disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Previous
            </button>
            {currentQuestion < WELLNESS_QUESTIONS.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentQuestion((current) => current + 1)}
                disabled={selectedAnswer === null || isSaving}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void completeAssessment()}
                disabled={selectedAnswer === null || isSaving}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-forest px-5 text-sm font-semibold text-white hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isSaving ? <LoaderCircle size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                {isSaving ? 'Saving assessment…' : 'Complete assessment'}
              </button>
            )}
          </div>
        </section>
      ) : (
        <AssessmentResult
          assessment={completedAssessment}
          onStartAgain={startAgain}
        />
      )}

      <section aria-live="polite">
        {isLoadingHistory ? (
          <div role="status" className="flex items-center gap-3 rounded-2xl bg-white p-5 text-sm text-ink-soft">
            <LoaderCircle size={18} className="animate-spin text-forest" />
            Loading your assessment history…
          </div>
        ) : historyError ? (
          <div role="alert" className="rounded-2xl bg-[#fff3ef] p-5 text-sm leading-6 text-[#8a4435]">
            <p>{historyError}</p>
            <button
              type="button"
              onClick={() => setHistoryReload((count) => count + 1)}
              className="mt-2 font-semibold underline underline-offset-2"
            >
              Try loading your history again
            </button>
          </div>
        ) : (
          <AssessmentHistory assessments={assessments} />
        )}
      </section>
    </div>
  )
}

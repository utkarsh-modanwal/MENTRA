import type { Database } from './database.types'
import { supabase, supabaseConfigurationError } from './supabase'

export const WELLNESS_QUESTIONS = [
  'Have you been feeling stressed recently?',
  'Do you find yourself overthinking small things?',
  'Have you been feeling sad or emotionally low?',
  'Are you having difficulty concentrating on studies or work?',
  'Have you been experiencing sleep problems?',
  'Do you feel tired even after taking rest?',
  'Have you lost interest in activities you usually enjoy?',
  'Do you feel overwhelmed by daily responsibilities?',
  'Do you find it difficult to share your feelings with someone?',
  'Have you been getting enough time for yourself and relaxation?',
] as const

export const WELLNESS_ANSWER_OPTIONS = [
  { value: 0, label: 'Not at all' },
  { value: 1, label: 'Sometimes' },
  { value: 2, label: 'Often' },
  { value: 3, label: 'Almost every day' },
] as const

export type WellnessAssessment =
  Database['public']['Tables']['wellness_assessments']['Row']

export type WellnessCategory = {
  label:
    | 'Positive Wellbeing'
    | 'Some Stress Indicators'
    | 'Elevated Stress Indicators'
    | 'High Stress Indicators'
  description: string
}

export type WellnessAction = {
  id: string
  title: string
  detail: string
}

const wellnessActions = {
  breathing: {
    id: 'breathing',
    title: 'Try a breathing pause',
    detail:
      'Set aside a minute for comfortable, unforced breathing. Stop if it feels uncomfortable and return to your usual pace.',
  },
  journaling: {
    id: 'journaling',
    title: 'Write a few lines',
    detail:
      'Jot down what has been on your mind and, if useful, one small next step. There is no need to make it polished.',
  },
  breaks: {
    id: 'breaks',
    title: 'Take a short break',
    detail:
      'Try a brief pause between tasks: stretch, get some water, or step away from a screen for a few minutes.',
  },
  sleep: {
    id: 'sleep',
    title: 'Make one small sleep routine change',
    detail:
      'Choose a regular wind-down time or a calming activity before bed, and see whether that small change suits you.',
  },
  activity: {
    id: 'activity',
    title: 'Add gentle movement',
    detail:
      'If accessible and comfortable, try a short walk, a stretch, or another low-pressure activity you enjoy.',
  },
  trustedPerson: {
    id: 'trusted-person',
    title: 'Reach out to someone you trust',
    detail:
      'Consider sharing one small part of what you are experiencing with someone who feels safe to talk to.',
  },
  personalTime: {
    id: 'personal-time',
    title: 'Protect a little time for yourself',
    detail:
      'If possible, set aside a small, realistic pocket of time for rest or something you enjoy.',
  },
} satisfies Record<string, WellnessAction>

function validateAnswers(answers: readonly number[]) {
  if (
    answers.length !== WELLNESS_QUESTIONS.length ||
    answers.some(
      (answer) => !Number.isInteger(answer) || answer < 0 || answer > 3,
    )
  ) {
    throw new Error('Complete all 10 assessment questions before continuing.')
  }
}

export function calculateWellnessScore(answers: readonly number[]) {
  validateAnswers(answers)
  return answers
    .slice(0, 9)
    .reduce((total, answer) => total + answer, 0) +
    (3 - answers[9])
}

export function getWellnessCategory(score: number): WellnessCategory {
  if (score <= 7) {
    return {
      label: 'Positive Wellbeing',
      description:
        'Your responses indicate relatively few current stress signals among the experiences in this questionnaire.',
    }
  }
  if (score <= 15) {
    return {
      label: 'Some Stress Indicators',
      description:
        'Your responses include some stress signals. A few supportive changes may be worth exploring at your own pace.',
    }
  }
  if (score <= 22) {
    return {
      label: 'Elevated Stress Indicators',
      description:
        'Your responses include several stress signals. Consider making room for support and activities that feel restorative.',
    }
  }
  return {
    label: 'High Stress Indicators',
    description:
      'Your responses include frequent stress signals. Consider reaching out to someone you trust and taking one manageable supportive step.',
  }
}

export function getWellnessActionPlan(
  answers: readonly number[],
): WellnessAction[] {
  validateAnswers(answers)
  const selected = new Set<string>()
  const add = (condition: boolean, ...actions: WellnessAction[]) => {
    if (condition) {
      for (const action of actions) selected.add(action.id)
    }
  }

  add(answers[0] >= 1, wellnessActions.breathing, wellnessActions.breaks)
  add(answers[1] >= 1, wellnessActions.journaling, wellnessActions.breathing)
  add(answers[2] >= 1, wellnessActions.trustedPerson, wellnessActions.activity)
  add(answers[3] >= 1, wellnessActions.breaks, wellnessActions.activity)
  add(answers[4] >= 1, wellnessActions.sleep)
  add(answers[5] >= 1, wellnessActions.breaks, wellnessActions.activity)
  add(answers[6] >= 1, wellnessActions.activity, wellnessActions.trustedPerson)
  add(answers[7] >= 1, wellnessActions.journaling, wellnessActions.breaks)
  add(answers[8] >= 1, wellnessActions.journaling, wellnessActions.trustedPerson)
  add(answers[9] <= 1, wellnessActions.personalTime, wellnessActions.breaks)

  if (selected.size === 0) {
    add(true, wellnessActions.activity, wellnessActions.personalTime)
  }

  return Object.values(wellnessActions).filter((action) =>
    selected.has(action.id),
  )
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigurationError ??
        'Wellness assessments are unavailable because Supabase is not configured.',
    )
  }
  return supabase
}

export async function loadWellnessAssessments(userId: string) {
  const { data, error } = await requireSupabase()
    .from('wellness_assessments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function saveWellnessAssessment(
  userId: string,
  answers: readonly number[],
) {
  const client = requireSupabase()
  const normalizedAnswers = [...answers]
  const totalScore = calculateWellnessScore(normalizedAnswers)
  const { data, error } = await client
    .from('wellness_assessments')
    .insert({
      answers: normalizedAnswers,
      total_score: totalScore,
    })
    .select('*')
    .single()

  if (error) throw error
  if (data.user_id !== userId) {
    throw new Error('The saved assessment did not match the signed-in account.')
  }
  return data
}

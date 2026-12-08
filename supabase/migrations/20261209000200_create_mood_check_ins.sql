create table if not exists public.mood_check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  check_in_date date not null,
  mood text not null,
  intensity smallint not null,
  emotion_tags text[] not null default '{}'::text[],
  reflection text,
  created_at timestamptz not null default now(),
  constraint mood_check_ins_mood_valid check (
    mood in ('very_low', 'low', 'okay', 'good', 'great')
  ),
  constraint mood_check_ins_intensity_valid check (
    intensity between 1 and 5
  ),
  constraint mood_check_ins_emotions_valid check (
    cardinality(emotion_tags) <= 5
    and emotion_tags <@ array[
      'happy',
      'calm',
      'sad',
      'anxious',
      'angry',
      'tired',
      'hopeful',
      'lonely',
      'grateful',
      'overwhelmed'
    ]::text[]
  ),
  constraint mood_check_ins_reflection_length check (
    reflection is null or char_length(reflection) <= 2000
  ),
  constraint mood_check_ins_user_date_unique unique (user_id, check_in_date)
);

alter table public.mood_check_ins enable row level security;

create policy "Users can read their own mood check-ins"
  on public.mood_check_ins
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own mood check-ins"
  on public.mood_check_ins
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.mood_check_ins from public, anon, authenticated;
grant select on public.mood_check_ins to authenticated;
grant insert (check_in_date, mood, intensity, emotion_tags, reflection)
  on public.mood_check_ins to authenticated;

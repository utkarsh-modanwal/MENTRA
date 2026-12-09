create table public.wellness_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  answers smallint[] not null,
  total_score smallint not null,
  created_at timestamptz not null default now(),
  constraint wellness_assessments_answers_valid check (
    array_ndims(answers) = 1
    and array_lower(answers, 1) = 1
    and cardinality(answers) = 10
    and array_position(answers, null::smallint) is null
    and answers <@ array[0, 1, 2, 3]::smallint[]
  ),
  constraint wellness_assessments_score_valid check (
    total_score between 0 and 30
    and total_score = (
      answers[1] + answers[2] + answers[3] + answers[4] + answers[5]
      + answers[6] + answers[7] + answers[8] + answers[9]
      + (3 - answers[10])
    )
  )
);

create index wellness_assessments_user_created_at_idx
  on public.wellness_assessments (user_id, created_at desc);

alter table public.wellness_assessments enable row level security;

create policy "Users can read their own wellness assessments"
  on public.wellness_assessments
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own wellness assessments"
  on public.wellness_assessments
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.wellness_assessments from public, anon, authenticated;
grant select on public.wellness_assessments to authenticated;
grant insert (answers, total_score)
  on public.wellness_assessments to authenticated;

notify pgrst, 'reload schema';

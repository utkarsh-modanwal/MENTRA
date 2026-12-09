alter table public.mood_check_ins
  drop constraint if exists mood_check_ins_emotions_valid;

alter table public.mood_check_ins
  add constraint mood_check_ins_emotions_valid check (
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
      'overwhelmed',
      'stressed',
      'motivated',
      'confused',
      'excited'
    ]::text[]
  );

create policy "Users can update their own mood check-ins"
  on public.mood_check_ins
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own mood check-ins"
  on public.mood_check_ins
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant update (mood, intensity, emotion_tags, reflection)
  on public.mood_check_ins to authenticated;
grant delete on public.mood_check_ins to authenticated;

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_entries_title_valid check (
    char_length(btrim(title)) between 1 and 160
  ),
  constraint journal_entries_content_valid check (
    char_length(btrim(content)) between 1 and 20000
  )
);

create index journal_entries_user_created_at_idx
  on public.journal_entries (user_id, created_at desc);

alter table public.journal_entries enable row level security;

create policy "Users can read their own journal entries"
  on public.journal_entries
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own journal entries"
  on public.journal_entries
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own journal entries"
  on public.journal_entries
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own journal entries"
  on public.journal_entries
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.journal_entries from public, anon, authenticated;
grant select, delete on public.journal_entries to authenticated;
grant insert (title, content) on public.journal_entries to authenticated;
grant update (title, content) on public.journal_entries to authenticated;

create or replace function public.set_journal_entry_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_journal_entry_updated_at()
  from public, anon, authenticated;

create trigger set_journal_entry_updated_at
  before update on public.journal_entries
  for each row
  execute function public.set_journal_entry_updated_at();

notify pgrst, 'reload schema';

alter table public.profiles
  add column if not exists timezone text;

create or replace function public.validate_profile_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.timezone is null then
    return new;
  end if;

  if btrim(new.timezone) = ''
    or not exists (
      select 1
      from pg_catalog.pg_timezone_names
      where name = new.timezone
    )
  then
    raise exception 'timezone must be a valid IANA timezone'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

revoke all on function public.validate_profile_timezone()
  from public, anon, authenticated;

create trigger validate_profile_timezone
  before insert or update of timezone on public.profiles
  for each row
  execute function public.validate_profile_timezone();

grant update (timezone) on public.profiles to authenticated;

create or replace function public.enforce_mood_check_in_local_date()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_timezone text;
  profile_local_today date;
begin
  if new.user_id is distinct from auth.uid() then
    raise exception 'check-in owner must match the authenticated user'
      using errcode = '42501';
  end if;

  select profiles.timezone
    into profile_timezone
    from public.profiles
    where profiles.id = new.user_id;

  if profile_timezone is null then
    raise exception 'a valid profile timezone is required before checking in'
      using errcode = '22023';
  end if;

  profile_local_today :=
    (statement_timestamp() at time zone profile_timezone)::date;

  if new.check_in_date is distinct from profile_local_today then
    raise exception 'check-in date must be today in the timezone stored on your profile'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_mood_check_in_local_date()
  from public, anon, authenticated;

create trigger enforce_mood_check_in_local_date
  before insert on public.mood_check_ins
  for each row
  execute function public.enforce_mood_check_in_local_date();

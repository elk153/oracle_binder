-- D-075: per-account preferences (interface language and theme), so another
-- device signed in to the same account gets the same choices. One row per
-- user; the app creates it at the first save (upsert).
create table public.user_preferences (
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  -- The interface languages the app offers (D-075: English, French, Dutch,
  -- German). Adding one later needs a migration that widens this check.
  language text not null default 'en'
    constraint user_preferences_language_check
      check (language in ('en', 'fr', 'nl', 'de')),
  theme text not null default 'dark'
    constraint user_preferences_theme_check
      check (theme in ('dark', 'light')),
  updated_at timestamptz not null default now(),
  constraint user_preferences_pkey primary key (user_id)
);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

-- Least privilege: signed-in users read, create and change their own row;
-- nobody deletes it from the app (the row goes with the account, cascade).
-- Updates are granted per column, as on binders.
revoke all on table public.user_preferences from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select, insert on table public.user_preferences to authenticated;
grant update (language, theme) on table public.user_preferences to authenticated;

create policy "Users can read their own preferences"
  on public.user_preferences
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own preferences"
  on public.user_preferences
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can change their own preferences"
  on public.user_preferences
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

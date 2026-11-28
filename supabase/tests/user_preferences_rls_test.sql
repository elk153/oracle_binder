-- D-075: grants, RLS and checks of public.user_preferences.
--
-- Runs locally (`npx supabase test db`) or on the linked project:
--   npx supabase db query --remote --file supabase/tests/user_preferences_rls_test.sql
-- Everything below happens in one transaction that ends with ROLLBACK, so the
-- test users, rows and, if it was not there, the pgTAP extension are all gone
-- afterwards.
begin;
-- pgTAP provides plan(), ok(), throws_ok() and the rest. Supabase installs
-- extensions in the `extensions` schema, so it goes on the search path too.
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(20);

insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'prefs-owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'prefs-other@example.com');

insert into public.user_preferences (user_id, language, theme)
values ('22222222-2222-2222-2222-222222222222', 'de', 'light');

-- Privileges and RLS
select ok(
  not has_table_privilege('anon', 'public.user_preferences', 'select, insert, update, delete'),
  'anon has no table privileges'
);
select ok(
  has_table_privilege('authenticated', 'public.user_preferences', 'select'),
  'authenticated can select preferences'
);
select ok(
  has_table_privilege('authenticated', 'public.user_preferences', 'insert'),
  'authenticated can insert preferences'
);
select ok(
  not has_table_privilege('authenticated', 'public.user_preferences', 'delete'),
  'authenticated cannot delete preferences'
);
select ok(
  has_column_privilege('authenticated', 'public.user_preferences', 'language', 'update')
    and has_column_privilege('authenticated', 'public.user_preferences', 'theme', 'update'),
  'authenticated can update language and theme'
);
select ok(
  not has_column_privilege('authenticated', 'public.user_preferences', 'user_id', 'update'),
  'authenticated cannot move a row to another user'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.user_preferences'::regclass),
  'row level security is enabled'
);

-- Anonymous visitors
set local role anon;
select throws_ok(
  $$select * from public.user_preferences$$,
  '42501', null, 'anon cannot read preferences'
);
select throws_ok(
  $$insert into public.user_preferences (language) values ('fr')$$,
  '42501', null, 'anon cannot save preferences'
);

-- The owner
set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
select is_empty(
  $$select user_id from public.user_preferences$$,
  'a user without a row sees no preferences, not another user''s'
);
-- The app saves with an upsert that leaves user_id to its default.
select results_eq(
  $$insert into public.user_preferences (language, theme) values ('fr', 'light')
    on conflict (user_id) do update set language = excluded.language, theme = excluded.theme
    returning language || '/' || theme$$,
  array['fr/light'],
  'owner creates their row with the default user_id'
);
select results_eq(
  $$insert into public.user_preferences (language, theme) values ('nl', 'dark')
    on conflict (user_id) do update set language = excluded.language, theme = excluded.theme
    returning language || '/' || theme$$,
  array['nl/dark'],
  'the same upsert changes the existing row'
);
select results_eq(
  $$select language || '/' || theme from public.user_preferences$$,
  array['nl/dark'],
  'owner sees only their own row'
);
select throws_ok(
  $$update public.user_preferences set language = 'es'$$,
  '23514', null, 'a language the app does not offer is refused'
);
select throws_ok(
  $$update public.user_preferences set theme = 'blue'$$,
  '23514', null, 'an unknown theme is refused'
);
select throws_ok(
  $$insert into public.user_preferences (user_id, language)
    values ('22222222-2222-2222-2222-222222222222', 'fr')$$,
  '42501', null, 'owner cannot create a row for another user'
);
select is_empty(
  $$update public.user_preferences set language = 'en'
    where user_id = '22222222-2222-2222-2222-222222222222'
    returning user_id$$,
  'owner cannot change another user''s row'
);
select throws_ok(
  $$delete from public.user_preferences$$,
  '42501', null, 'owner cannot delete preferences'
);

-- The other user is untouched
set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select results_eq(
  $$select language || '/' || theme from public.user_preferences$$,
  array['de/light'],
  'the other user still has their own preferences'
);

reset role;
select ok(
  (select updated_at > '2000-01-01'::timestamptz from public.user_preferences
   where user_id = '11111111-1111-1111-1111-111111111111'),
  'updated_at is set'
);

select * from finish();
rollback;

-- D-083: the hand of the day switch width (user_preferences.hand_breakpoint).
-- Runs locally (`npx supabase test db`); ends with ROLLBACK.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'breakpoint-owner@example.com');

select ok(
  has_column_privilege('authenticated', 'public.user_preferences', 'hand_breakpoint', 'update'),
  'authenticated can update hand_breakpoint'
);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select results_eq(
  $$insert into public.user_preferences default values returning hand_breakpoint$$,
  array[860],
  'a new row starts at 860 px'
);

select lives_ok(
  $$update public.user_preferences set hand_breakpoint = 620$$,
  'the lowest width, 620, is accepted'
);
select lives_ok(
  $$update public.user_preferences set hand_breakpoint = 1900$$,
  'the highest width, 1900, is accepted'
);
select lives_ok(
  $$update public.user_preferences set hand_breakpoint = 1020$$,
  'a width on a 40 px step is accepted'
);
select throws_ok(
  $$update public.user_preferences set hand_breakpoint = 580$$,
  '23514',
  null,
  'a width below 620 is refused'
);
select throws_ok(
  $$update public.user_preferences set hand_breakpoint = 1940$$,
  '23514',
  null,
  'a width above 1900 is refused'
);
select throws_ok(
  $$update public.user_preferences set hand_breakpoint = 870$$,
  '23514',
  null,
  'a width between two steps is refused'
);
select throws_ok(
  $$update public.user_preferences set hand_breakpoint = null$$,
  '23502',
  null,
  'the width cannot be empty'
);

select * from finish();
rollback;

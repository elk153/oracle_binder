-- D-085: value checks, size limits, bulk RPC caps and the trigger grant.
-- Runs locally (`npx supabase test db`); ends with ROLLBACK.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'checks-owner@example.com');

insert into public.binders (id, user_id, name)
values ('a0000000-0000-0000-0000-00000000000a', '11111111-1111-1111-1111-111111111111', 'Folder');

insert into public.decks (id, user_id, name)
values ('d0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Deck');

insert into public.binder_cards (id, user_id, scryfall_id, rarity, status)
values ('c0000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
        'f0000000-0000-0000-0000-000000000001', 'rare', 'owned');

-- 5. The trigger function has no execute grant.
select ok(
  not has_function_privilege('authenticated', 'public.sync_binder_copy_deck_location()', 'execute'),
  'authenticated cannot execute the trigger function'
);

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

-- 1. Closed sets.
select lives_ok(
  $$update public.binder_cards set condition = 'Near Mint', finish = 'Etched foil',
      language = 'Simplified Chinese', acquisition_type = 'Prize / Reward',
      acquisition_format = 'Collection / lot'$$,
  'every column accepts a value from the app''s lists'
);
select lives_ok(
  $$update public.binder_cards set condition = null, finish = null, language = null,
      acquisition_type = null, acquisition_format = null$$,
  'the optional columns still accept null'
);
select throws_ok($$update public.binder_cards set status = 'Owned'$$, '23514', null,
  'a status outside the list (wrong case) is refused');
select throws_ok($$update public.binder_cards set condition = 'Mint'$$, '23514', null,
  'an unknown condition is refused');
select throws_ok($$update public.binder_cards set finish = 'foil'$$, '23514', null,
  'an unknown finish is refused');
select throws_ok($$update public.binder_cards set language = 'fr'$$, '23514', null,
  'a language code instead of a name is refused');
select throws_ok($$update public.binder_cards set acquisition_type = '<script>'$$, '23514', null,
  'an unknown acquisition type is refused');
select throws_ok($$update public.binder_cards set acquisition_format = 'Crate'$$, '23514', null,
  'an unknown acquisition format is refused');

-- 2. Text lengths.
select lives_ok($$update public.binders set name = repeat('a', 100)$$,
  'a binder name of 100 characters is accepted');
select throws_ok($$update public.binders set name = repeat('a', 101)$$, '23514', null,
  'a binder name of 101 characters is refused');
select lives_ok($$update public.decks set name = repeat('a', 100), notes = repeat('n', 2000)$$,
  'a deck name of 100 and notes of 2000 characters are accepted');
select throws_ok($$update public.decks set name = repeat('a', 101)$$, '23514', null,
  'a deck name of 101 characters is refused');
select throws_ok($$update public.decks set notes = repeat('n', 2001)$$, '23514', null,
  'deck notes of 2001 characters are refused');
select lives_ok($$update public.binder_cards set location = repeat('l', 200), notes = repeat('n', 2000)$$,
  'a copy location of 200 and notes of 2000 characters are accepted');
select throws_ok($$update public.binder_cards set location = repeat('l', 201)$$, '23514', null,
  'a copy location of 201 characters is refused');
select throws_ok($$update public.binder_cards set notes = repeat('n', 2001)$$, '23514', null,
  'copy notes of 2001 characters are refused');
select lives_ok($$update public.binder_cards set location = 'Ä' || repeat('l', 199)$$,
  'the length counts characters, not bytes');

-- 3. Bulk arrays: 501 ids are refused before any lookup (22023), while 500
-- unknown ids get past the cap and fail on ownership (P0002).
select throws_ok(
  $$select public.delete_binder_copies(array(select gen_random_uuid() from generate_series(1, 501)))$$,
  '22023', 'At most 500 copy ids can be changed at once.',
  'delete_binder_copies refuses 501 ids'
);
select throws_ok(
  $$select public.delete_binder_copies(array(select gen_random_uuid() from generate_series(1, 500)))$$,
  'P0002', null,
  'delete_binder_copies accepts 500 ids past the cap'
);
select throws_ok(
  $$select * from public.dispose_binder_copies(array(select gen_random_uuid() from generate_series(1, 501)), 'sold')$$,
  '22023', 'At most 500 copy ids can be changed at once.',
  'dispose_binder_copies refuses 501 ids'
);
select throws_ok(
  $$select * from public.remove_deck_entries(array(select gen_random_uuid() from generate_series(1, 501)), null)$$,
  '22023', 'At most 500 deck entry ids can be changed at once.',
  'remove_deck_entries refuses 501 ids'
);
select throws_ok(
  $$select public.delete_deck_entries(array(select gen_random_uuid() from generate_series(1, 501)))$$,
  '22023', 'At most 500 deck entry ids can be changed at once.',
  'delete_deck_entries refuses 501 ids'
);

-- 4. move_binder_copy_to_location validates the status itself.
select throws_ok(
  $$select * from public.move_binder_copy_to_location(
      'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-00000000000a', null,
      '{"status": "Owned"}'::jsonb)$$,
  '22023', 'Invalid copy status.',
  'move_binder_copy_to_location refuses an unknown status'
);
select results_eq(
  $$select binder_id from public.move_binder_copy_to_location(
      'c0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-00000000000a', null,
      '{"status": "owned"}'::jsonb)$$,
  array['a0000000-0000-0000-0000-00000000000a'::uuid],
  'move_binder_copy_to_location still moves a copy with a known status'
);

-- The deck trigger still works without the grant: adding the copy to a deck
-- fires sync_binder_copy_deck_location and clears its folder.
select lives_ok(
  $$select * from public.move_binder_copy_to_location(
      'c0000000-0000-0000-0000-000000000001', null, 'd0000000-0000-0000-0000-000000000001', '{}'::jsonb)$$,
  'moving a copy into a deck works without the trigger grant'
);
select results_eq(
  $$select binder_id from public.binder_cards where id = 'c0000000-0000-0000-0000-000000000001'$$,
  array[null::uuid],
  'the copy in a deck has no folder'
);

select * from finish();
rollback;

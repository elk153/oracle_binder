-- D-082: the chosen deck cover (decks.cover_card_id).
begin;
select no_plan();

insert into auth.users (id, email)
values
  ('11111111-1111-1111-1111-111111111111', 'cover-owner@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'cover-other@example.com');

insert into public.decks (id, user_id, name)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Cover deck'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Second deck');

insert into public.deck_cards (id, user_id, deck_id, kind, scryfall_id)
values
  ('cccccccc-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-0000-0000-0000-000000000001', 'proxy', '44444444-4444-4444-4444-444444444441'),
  ('cccccccc-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-0000-0000-0000-000000000001', 'virtual', '44444444-4444-4444-4444-444444444442'),
  ('cccccccc-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'aaaaaaaa-0000-0000-0000-000000000002', 'proxy', '44444444-4444-4444-4444-444444444443');

select has_column('public', 'decks', 'cover_card_id', 'decks has a cover_card_id column');

set local role authenticated;
set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

select lives_ok(
  $$update public.decks
    set cover_card_id = 'cccccccc-0000-0000-0000-000000000001'
    where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a user can choose an entry of the deck as its cover'
);

select throws_ok(
  $$update public.decks
    set cover_card_id = 'cccccccc-0000-0000-0000-000000000003'
    where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23503',
  null,
  'an entry of another deck cannot be the cover'
);

select lives_ok(
  $$update public.decks
    set cover_card_id = null
    where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a user can go back to the automatic cover'
);

set local request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';

select is_empty(
  $$update public.decks
    set cover_card_id = 'cccccccc-0000-0000-0000-000000000001'
    where id = 'aaaaaaaa-0000-0000-0000-000000000001'
    returning id$$,
  'another user cannot choose the cover of a deck they do not own'
);

set local request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

update public.decks
  set cover_card_id = 'cccccccc-0000-0000-0000-000000000001'
  where id = 'aaaaaaaa-0000-0000-0000-000000000001';

select lives_ok(
  $$delete from public.deck_cards
    where id = 'cccccccc-0000-0000-0000-000000000001'$$,
  'the cover entry can be removed from the deck'
);

select is(
  (select cover_card_id from public.decks where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  null,
  'removing the cover entry goes back to the automatic cover'
);

update public.decks
  set cover_card_id = 'cccccccc-0000-0000-0000-000000000002'
  where id = 'aaaaaaaa-0000-0000-0000-000000000001';

select lives_ok(
  $$update public.deck_cards
    set deck_id = 'aaaaaaaa-0000-0000-0000-000000000002'
    where id = 'cccccccc-0000-0000-0000-000000000002'$$,
  'the cover entry can move to another deck'
);

select is(
  (select cover_card_id from public.decks where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  null,
  'moving the cover entry away goes back to the automatic cover'
);

select lives_ok(
  $$delete from public.decks where id = 'aaaaaaaa-0000-0000-0000-000000000002'$$,
  'a deck with entries can still be deleted'
);

select * from finish();
rollback;

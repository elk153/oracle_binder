-- Read-only audit for D-085 (migration 20261212145611_value_checks).
-- Run it in the Supabase SQL editor (or psql) on the linked project before
-- `db push`. Every row it returns would make the migration fail: fix those
-- rows by hand (for example in the Table editor), then run it again until it
-- returns nothing. It only reads; it changes nothing.

select 'binder_cards.status' as problem, id, user_id, status as value
from public.binder_cards
where status not in ('owned', 'sold', 'lost', 'given_away')
union all
select 'binder_cards.condition' as problem, id, user_id, condition as value
from public.binder_cards
where condition not in ('Near Mint', 'Lightly Played', 'Moderately Played', 'Heavily Played', 'Damaged')
union all
select 'binder_cards.finish' as problem, id, user_id, finish as value
from public.binder_cards
where finish not in ('Non-foil', 'Foil', 'Etched foil')
union all
select 'binder_cards.language' as problem, id, user_id, language as value
from public.binder_cards
where language not in ('French', 'English', 'Ancient Greek', 'Arabic', 'Dwarvish', 'German', 'Hebrew', 'Italian', 'Japanese', 'Klingon', 'Korean', 'Latin', 'Phyrexian', 'Portuguese', 'Quenya', 'Russian', 'Sanskrit', 'Simplified Chinese', 'Spanish', 'Traditional Chinese')
union all
select 'binder_cards.acquisition_type' as problem, id, user_id, acquisition_type as value
from public.binder_cards
where acquisition_type not in ('Purchase', 'Trade', 'Gift', 'Prize / Reward', 'Found', 'Other')
union all
select 'binder_cards.acquisition_format' as problem, id, user_id, acquisition_format as value
from public.binder_cards
where acquisition_format not in ('Single', 'Booster pack', 'Booster box', 'Preconstructed deck', 'Collection / lot', 'Other')
union all
select 'binder_cards.location > 200', id, user_id, char_length(location)::text
from public.binder_cards where char_length(location) > 200
union all
select 'binder_cards.notes > 2000', id, user_id, char_length(notes)::text
from public.binder_cards where char_length(notes) > 2000
union all
select 'binders.name > 100', id, user_id, char_length(name)::text
from public.binders where char_length(name) > 100
union all
select 'decks.name > 100', id, user_id, char_length(name)::text
from public.decks where char_length(name) > 100
union all
select 'decks.notes > 2000', id, user_id, char_length(notes)::text
from public.decks where char_length(notes) > 2000
order by problem, user_id;

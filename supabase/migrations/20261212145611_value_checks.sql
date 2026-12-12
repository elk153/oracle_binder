-- D-085: value checks and size limits (review of 8 Dec 2026).
-- RLS decides who writes a row, not what goes in it; the publishable key is
-- public, so anyone signed in can call the API without the app. These checks
-- limit closed-set columns to the app's own lists, cap text lengths and the
-- bulk RPC arrays, and drop a needless grant.
--
-- Before applying: run supabase/audit/20261212145611_value_checks_audit.sql
-- (read-only) on the linked project and fix every row it lists. The
-- constraints are validated, so a stray row makes this migration fail and
-- nothing changes.
--
-- The lists come from src/features/binder/copyOptions.ts (CONDITIONS,
-- FINISHES, ACQUISITION_TYPES, ACQUISITION_FORMATS, LANGUAGES from
-- src/features/cardLanguages.ts) and COPY_STATUSES in BinderCopyForm.tsx.
-- Adding a value there needs a migration that changes the check here.
-- The existing non-blank checks stay; the new ones are added beside them.

-- 1. Closed sets.
alter table public.binder_cards
  add constraint binder_cards_status_known
    check (status in ('owned', 'sold', 'lost', 'given_away')),
  add constraint binder_cards_condition_known
    check (condition is null or condition in ('Near Mint', 'Lightly Played', 'Moderately Played', 'Heavily Played', 'Damaged')),
  add constraint binder_cards_finish_known
    check (finish is null or finish in ('Non-foil', 'Foil', 'Etched foil')),
  add constraint binder_cards_language_known
    check (language is null or language in ('French', 'English', 'Ancient Greek', 'Arabic', 'Dwarvish', 'German', 'Hebrew', 'Italian', 'Japanese', 'Klingon', 'Korean', 'Latin', 'Phyrexian', 'Portuguese', 'Quenya', 'Russian', 'Sanskrit', 'Simplified Chinese', 'Spanish', 'Traditional Chinese')),
  add constraint binder_cards_acquisition_type_known
    check (acquisition_type is null or acquisition_type in ('Purchase', 'Trade', 'Gift', 'Prize / Reward', 'Found', 'Other')),
  add constraint binder_cards_acquisition_format_known
    check (acquisition_format is null or acquisition_format in ('Single', 'Booster pack', 'Booster box', 'Preconstructed deck', 'Collection / lot', 'Other'));

-- 2. Text lengths (characters, not bytes).
alter table public.binders
  add constraint binders_name_length check (char_length(name) <= 100);

alter table public.decks
  add constraint decks_name_length check (char_length(name) <= 100),
  add constraint decks_notes_length check (notes is null or char_length(notes) <= 2000);

alter table public.binder_cards
  add constraint binder_cards_location_length
    check (location is null or char_length(location) <= 200),
  add constraint binder_cards_notes_length
    check (notes is null or char_length(notes) <= 2000);

-- 3. At most 500 ids per bulk call. The bodies are those of
-- 20261123185905_card_removal.sql with only the cap added; create or replace
-- keeps the existing grants.
create or replace function public.delete_binder_copies(p_copy_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_requested integer;
  v_found integer;
begin
  if auth.uid() is null then
    raise exception using
      errcode = '42501',
      message = 'An authenticated user is required.';
  end if;

  if p_copy_ids is null
    or cardinality(p_copy_ids) = 0
    or array_position(p_copy_ids, null) is not null
  then
    raise exception using
      errcode = '22023',
      message = 'At least one copy id is required, and none may be empty.';
  end if;

  -- D-085: at most 500 ids in one call.
  if cardinality(p_copy_ids) > 500 then
    raise exception using
      errcode = '22023',
      message = 'At most 500 copy ids can be changed at once.';
  end if;

  select count(distinct requested.id)
  into v_requested
  from unnest(p_copy_ids) as requested(id);

  select count(*)
  into v_found
  from (
    select copy.id
    from public.binder_cards as copy
    where copy.id = any(p_copy_ids)
      and copy.user_id = (select auth.uid())
    for update
  ) as locked;

  if v_found <> v_requested then
    raise exception using
      errcode = 'P0002',
      message = 'Binder copy not found or not owned by the current user.';
  end if;

  -- D-034: a deck entry that used this copy stays in its deck as virtual.
  update public.deck_cards
  set
    kind = 'virtual',
    binder_card_id = null
  where binder_card_id = any(p_copy_ids)
    and user_id = (select auth.uid());

  delete from public.binder_cards
  where id = any(p_copy_ids)
    and user_id = (select auth.uid());
end;
$function$;

create or replace function public.dispose_binder_copies(
  p_copy_ids uuid[],
  p_disposal_status text
)
returns setof public.binder_cards
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_requested integer;
  v_found integer;
begin
  if auth.uid() is null then
    raise exception using
      errcode = '42501',
      message = 'An authenticated user is required.';
  end if;

  if p_disposal_status is null
    or p_disposal_status not in ('sold', 'lost', 'given_away')
  then
    raise exception using
      errcode = '22023',
      message = 'Invalid disposal status.';
  end if;

  if p_copy_ids is null
    or cardinality(p_copy_ids) = 0
    or array_position(p_copy_ids, null) is not null
  then
    raise exception using
      errcode = '22023',
      message = 'At least one copy id is required, and none may be empty.';
  end if;

  -- D-085: at most 500 ids in one call.
  if cardinality(p_copy_ids) > 500 then
    raise exception using
      errcode = '22023',
      message = 'At most 500 copy ids can be changed at once.';
  end if;

  select count(distinct requested.id)
  into v_requested
  from unnest(p_copy_ids) as requested(id);

  select count(*)
  into v_found
  from (
    select copy.id
    from public.binder_cards as copy
    where copy.id = any(p_copy_ids)
      and copy.user_id = (select auth.uid())
    for update
  ) as locked;

  if v_found <> v_requested then
    raise exception using
      errcode = 'P0002',
      message = 'Binder copy not found or not owned by the current user.';
  end if;

  if exists (
    select 1
    from public.binder_cards as copy
    where copy.id = any(p_copy_ids)
      and copy.status <> 'owned'
  ) then
    raise exception using
      errcode = '22023',
      message = 'Only owned copies can be disposed.';
  end if;

  -- D-034: a deck entry that used this copy stays in its deck as virtual.
  update public.deck_cards
  set
    kind = 'virtual',
    binder_card_id = null
  where binder_card_id = any(p_copy_ids)
    and user_id = (select auth.uid());

  update public.binder_cards
  set
    status = p_disposal_status,
    disposed_at = now()
  where id = any(p_copy_ids)
    and user_id = (select auth.uid());

  return query
  select copy.*
  from public.binder_cards as copy
  where copy.id = any(p_copy_ids)
    and copy.user_id = (select auth.uid());
end;
$function$;

create or replace function public.remove_deck_entries(
  p_entry_ids uuid[],
  p_binder_id uuid
)
returns setof public.binder_cards
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_requested integer;
  v_found integer;
  v_copy_ids uuid[];
begin
  if auth.uid() is null then
    raise exception using
      errcode = '42501',
      message = 'An authenticated user is required.';
  end if;

  if p_entry_ids is null
    or cardinality(p_entry_ids) = 0
    or array_position(p_entry_ids, null) is not null
  then
    raise exception using
      errcode = '22023',
      message = 'At least one deck entry id is required, and none may be empty.';
  end if;

  -- D-085: at most 500 ids in one call.
  if cardinality(p_entry_ids) > 500 then
    raise exception using
      errcode = '22023',
      message = 'At most 500 deck entry ids can be changed at once.';
  end if;

  if p_binder_id is not null and not exists (
    select 1
    from public.binders
    where id = p_binder_id
      and user_id = (select auth.uid())
  ) then
    raise exception using
      errcode = 'P0002',
      message = 'Binder not found or not owned by the current user.';
  end if;

  select count(distinct requested.id)
  into v_requested
  from unnest(p_entry_ids) as requested(id);

  select count(*), array_agg(locked.binder_card_id)
    filter (where locked.kind = 'binder')
  into v_found, v_copy_ids
  from (
    select entry.id, entry.kind, entry.binder_card_id
    from public.deck_cards as entry
    where entry.id = any(p_entry_ids)
      and entry.user_id = (select auth.uid())
    for update
  ) as locked;

  if v_found <> v_requested then
    raise exception using
      errcode = 'P0002',
      message = 'Deck entry not found or not owned by the current user.';
  end if;

  v_copy_ids := coalesce(v_copy_ids, '{}');

  -- The deck_cards_sync_binder_copy_location trigger sends each owned copy
  -- to Loose when its entry is deleted; the update below then files it in
  -- the chosen folder. The entries must be gone first: the binder_cards
  -- update policy refuses a folder while a Binder-kind deck entry exists.
  delete from public.deck_cards
  where id = any(p_entry_ids)
    and user_id = (select auth.uid());

  if p_binder_id is not null and cardinality(v_copy_ids) > 0 then
    update public.binder_cards
    set binder_id = p_binder_id
    where id = any(v_copy_ids)
      and user_id = (select auth.uid());
  end if;

  return query
  select copy.*
  from public.binder_cards as copy
  where copy.id = any(v_copy_ids)
    and copy.user_id = (select auth.uid());
end;
$function$;

create or replace function public.delete_deck_entries(p_entry_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_requested integer;
  v_found integer;
  v_copy_ids uuid[];
begin
  if auth.uid() is null then
    raise exception using
      errcode = '42501',
      message = 'An authenticated user is required.';
  end if;

  if p_entry_ids is null
    or cardinality(p_entry_ids) = 0
    or array_position(p_entry_ids, null) is not null
  then
    raise exception using
      errcode = '22023',
      message = 'At least one deck entry id is required, and none may be empty.';
  end if;

  -- D-085: at most 500 ids in one call.
  if cardinality(p_entry_ids) > 500 then
    raise exception using
      errcode = '22023',
      message = 'At most 500 deck entry ids can be changed at once.';
  end if;

  select count(distinct requested.id)
  into v_requested
  from unnest(p_entry_ids) as requested(id);

  select count(*), array_agg(locked.binder_card_id)
    filter (where locked.kind = 'binder')
  into v_found, v_copy_ids
  from (
    select entry.id, entry.kind, entry.binder_card_id
    from public.deck_cards as entry
    where entry.id = any(p_entry_ids)
      and entry.user_id = (select auth.uid())
    for update
  ) as locked;

  if v_found <> v_requested then
    raise exception using
      errcode = 'P0002',
      message = 'Deck entry not found or not owned by the current user.';
  end if;

  v_copy_ids := coalesce(v_copy_ids, '{}');

  -- Entries first: deck_cards.binder_card_id references the copy without
  -- a cascade, so the copy can only be deleted once its entry is gone.
  delete from public.deck_cards
  where id = any(p_entry_ids)
    and user_id = (select auth.uid());

  delete from public.binder_cards
  where id = any(v_copy_ids)
    and user_id = (select auth.uid());
end;
$function$;

-- 4. move_binder_copy_to_location validates the status. The body is that of
-- 20261107084804_exclusive_deck_copy_storage.sql with only the check added.
create or replace function public.move_binder_copy_to_location(
  p_copy_id uuid,
  p_binder_id uuid,
  p_deck_id uuid,
  p_copy_changes jsonb
)
returns setof public.binder_cards
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_copy public.binder_cards%rowtype;
  v_next_status text;
  v_deck_entry_id uuid;
begin
  if auth.uid() is null then
    raise exception using
      errcode = '42501',
      message = 'An authenticated user is required.';
  end if;

  if p_binder_id is not null and p_deck_id is not null then
    raise exception using
      errcode = '22023',
      message = 'A copy can have only one storage location.';
  end if;

  if p_copy_changes is null or jsonb_typeof(p_copy_changes) <> 'object' then
    raise exception using
      errcode = '22023',
      message = 'Copy changes must be a JSON object.';
  end if;

  if exists (
    select 1
    from jsonb_object_keys(p_copy_changes) as changes(field_name)
    where field_name not in (
      'status',
      'acquisition_type',
      'acquisition_format',
      'condition',
      'finish',
      'language',
      'purchase_price',
      'acquired_at',
      'location',
      'notes',
      'disposed_at',
      'disposal_price'
    )
  ) then
    raise exception using
      errcode = '22023',
      message = 'Copy changes contain an unsupported field.';
  end if;

  select *
  into v_copy
  from public.binder_cards
  where id = p_copy_id
    and user_id = (select auth.uid())
  for update;

  if not found then
    raise exception using
      errcode = 'P0002',
      message = 'Binder copy not found or not owned by the current user.';
  end if;

  v_next_status := coalesce(p_copy_changes ->> 'status', v_copy.status);
  -- D-085: the same list as the binder_cards status check, with its own
  -- message (review issue 4: "Owned" would never match status = 'owned').
  if v_next_status not in ('owned', 'sold', 'lost', 'given_away') then
    raise exception using
      errcode = '22023',
      message = 'Invalid copy status.';
  end if;
  if p_deck_id is not null and v_next_status <> 'owned' then
    raise exception using
      errcode = '22023',
      message = 'Only owned copies can be assigned to a deck.';
  end if;

  if p_binder_id is not null and not exists (
    select 1
    from public.binders
    where id = p_binder_id
      and user_id = (select auth.uid())
  ) then
    raise exception using
      errcode = 'P0002',
      message = 'Binder not found or not owned by the current user.';
  end if;

  if p_deck_id is not null and not exists (
    select 1
    from public.decks
    where id = p_deck_id
      and user_id = (select auth.uid())
  ) then
    raise exception using
      errcode = 'P0002',
      message = 'Deck not found or not owned by the current user.';
  end if;

  select id
  into v_deck_entry_id
  from public.deck_cards
  where binder_card_id = v_copy.id
    and kind = 'binder'
    and user_id = (select auth.uid())
  for update;

  if p_deck_id is null then
    if v_deck_entry_id is not null then
      update public.deck_cards
      set kind = 'virtual',
          binder_card_id = null
      where id = v_deck_entry_id
        and user_id = (select auth.uid());
    end if;
  elsif v_deck_entry_id is not null then
    update public.deck_cards
    set deck_id = p_deck_id,
        scryfall_id = v_copy.scryfall_id
    where id = v_deck_entry_id
      and user_id = (select auth.uid());
  else
    insert into public.deck_cards (
      user_id,
      deck_id,
      kind,
      binder_card_id,
      scryfall_id
    )
    values (
      (select auth.uid()),
      p_deck_id,
      'binder',
      v_copy.id,
      v_copy.scryfall_id
    );
  end if;

  update public.binder_cards as copy
  set
    binder_id = case when p_deck_id is null then p_binder_id else null end,
    status = v_next_status,
    acquisition_type = case
      when p_copy_changes ? 'acquisition_type'
        then p_copy_changes ->> 'acquisition_type'
      else copy.acquisition_type
    end,
    acquisition_format = case
      when p_copy_changes ? 'acquisition_format'
        then p_copy_changes ->> 'acquisition_format'
      else copy.acquisition_format
    end,
    condition = case
      when p_copy_changes ? 'condition'
        then p_copy_changes ->> 'condition'
      else copy.condition
    end,
    finish = case
      when p_copy_changes ? 'finish'
        then p_copy_changes ->> 'finish'
      else copy.finish
    end,
    language = case
      when p_copy_changes ? 'language'
        then p_copy_changes ->> 'language'
      else copy.language
    end,
    purchase_price = case
      when p_copy_changes ? 'purchase_price'
        then (p_copy_changes ->> 'purchase_price')::numeric
      else copy.purchase_price
    end,
    acquired_at = case
      when p_copy_changes ? 'acquired_at'
        then (p_copy_changes ->> 'acquired_at')::timestamptz
      else copy.acquired_at
    end,
    location = case
      when p_copy_changes ? 'location'
        then p_copy_changes ->> 'location'
      else copy.location
    end,
    notes = case
      when p_copy_changes ? 'notes'
        then p_copy_changes ->> 'notes'
      else copy.notes
    end,
    disposed_at = case
      when p_copy_changes ? 'disposed_at'
        then (p_copy_changes ->> 'disposed_at')::timestamptz
      else copy.disposed_at
    end,
    disposal_price = case
      when p_copy_changes ? 'disposal_price'
        then (p_copy_changes ->> 'disposal_price')::numeric
      else copy.disposal_price
    end
  where copy.id = v_copy.id
    and copy.user_id = (select auth.uid())
  returning * into v_copy;

  return next v_copy;
  return;
end;
$function$;

-- 5. A trigger function runs with the rights of the statement that fires it;
-- callers need no execute grant, so authenticated loses it.
revoke execute on function public.sync_binder_copy_deck_location()
  from authenticated;

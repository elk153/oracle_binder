-- Reverses the D-085 value_checks migration (20261212145611). Run it by hand.
-- The constraints are dropped, the five functions go back to their earlier
-- bodies (no array cap, no status check in move_binder_copy_to_location) and
-- the trigger function's execute grant comes back. No data changes.

alter table public.binder_cards
  drop constraint if exists binder_cards_status_known,
  drop constraint if exists binder_cards_condition_known,
  drop constraint if exists binder_cards_finish_known,
  drop constraint if exists binder_cards_language_known,
  drop constraint if exists binder_cards_acquisition_type_known,
  drop constraint if exists binder_cards_acquisition_format_known,
  drop constraint if exists binder_cards_location_length,
  drop constraint if exists binder_cards_notes_length;

alter table public.binders
  drop constraint if exists binders_name_length;

alter table public.decks
  drop constraint if exists decks_name_length,
  drop constraint if exists decks_notes_length;

-- Bodies from 20261123185905_card_removal.sql.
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

-- Body from 20261107084804_exclusive_deck_copy_storage.sql.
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

grant execute on function public.sync_binder_copy_deck_location()
  to authenticated;

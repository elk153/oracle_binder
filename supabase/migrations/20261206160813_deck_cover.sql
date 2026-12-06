-- D-082: the user can choose which deck entry is the deck's cover.
-- cover_card_id null means the automatic cover (computed in the app).

-- The foreign key below pairs a deck with an entry of that same deck, so it
-- needs (deck_id, id) to be unique; id alone already is (primary key).
alter table public.deck_cards
  add constraint deck_cards_deck_id_id_key unique (deck_id, id);

alter table public.decks
  add column cover_card_id uuid;

-- The chosen entry must belong to this deck (and so to the same user).
-- Deleting the entry resets only cover_card_id, back to the automatic cover.
alter table public.decks
  add constraint decks_cover_card_fkey
    foreign key (id, cover_card_id)
    references public.deck_cards (deck_id, id)
    on delete set null (cover_card_id);

-- An entry that moves to another deck stops being the old deck's cover.
-- Runs before the update, so the foreign key above does not block the move.
create function public.clear_deck_cover_on_entry_move()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if new.deck_id is distinct from old.deck_id then
    update public.decks
      set cover_card_id = null
      where id = old.deck_id
        and cover_card_id = old.id;
  end if;
  return new;
end;
$function$;

create trigger deck_cards_clear_deck_cover_on_move
  before update of deck_id on public.deck_cards
  for each row execute function public.clear_deck_cover_on_entry_move();

-- Updates on decks are granted per column (see 20261102174623_decks_schema.sql);
-- the existing update policy already limits them to the user's own decks.
grant update (cover_card_id) on table public.decks to authenticated;

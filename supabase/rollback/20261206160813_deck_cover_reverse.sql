-- Reverses the D-082 deck_cover migration. Saved cover choices are lost and
-- every deck goes back to the automatic cover.
-- Roll back the app first: the D-082 app reads and writes cover_card_id.
drop trigger if exists deck_cards_clear_deck_cover_on_move on public.deck_cards;
drop function if exists public.clear_deck_cover_on_entry_move();

-- Dropping the column also drops its foreign key and column grant.
alter table public.decks
  drop column if exists cover_card_id;

alter table public.deck_cards
  drop constraint if exists deck_cards_deck_id_id_key;

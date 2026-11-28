-- D-081: the account remembers how the hand of the day is shown on small
-- screens (860 px and below): a swipeable carousel or a spotlight with a mini
-- fan. Existing rows get the default, carousel.
alter table public.user_preferences
  add column hand_layout text not null default 'carousel'
    constraint user_preferences_hand_layout_check
      check (hand_layout in ('carousel', 'spotlight'));

-- Updates are granted per column (see 20261128142627_user_preferences.sql);
-- select and insert are table-wide grants and already cover the new column.
grant update (hand_layout) on table public.user_preferences to authenticated;

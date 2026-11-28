-- Reverses the D-081 hand_layout migration. Dropping the column also drops
-- its check constraint and column grant. Saved choices are lost; devices keep
-- their own copy in localStorage (oracle-binder.hand-layout).
-- Roll back the app first: the D-081 app reads and writes this column.
alter table public.user_preferences
  drop column if exists hand_layout;

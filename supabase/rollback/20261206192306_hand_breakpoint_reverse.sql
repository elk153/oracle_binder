-- Reverses the D-083 hand_breakpoint migration. Dropping the column also
-- drops its check constraint and column grant. Saved widths are lost; devices
-- keep their own copy in localStorage (oracle-binder.hand-breakpoint).
-- Roll back the app first: the D-083 app reads and writes this column.
alter table public.user_preferences
  drop column if exists hand_breakpoint;

-- D-083: the window width (px) at and below which Home shows the
-- small-screen hand of the day (D-081) instead of the desktop fan. 620 to
-- 1900 in steps of 40; existing rows get the default, 860 (the switch point
-- until now).
alter table public.user_preferences
  add column hand_breakpoint integer not null default 860
    constraint user_preferences_hand_breakpoint_check
      check (
        hand_breakpoint between 620 and 1900
        and (hand_breakpoint - 620) % 40 = 0
      );

-- Updates are granted per column (see 20261128142627_user_preferences.sql);
-- select and insert are table-wide grants and already cover the new column.
grant update (hand_breakpoint) on table public.user_preferences to authenticated;

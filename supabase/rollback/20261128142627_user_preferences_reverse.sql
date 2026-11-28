-- Reverses 20261128142627_user_preferences.sql. Dropping the table also drops
-- its trigger, policies and privileges. Saved preferences are lost; devices
-- keep their own copy in localStorage.
drop table if exists public.user_preferences;

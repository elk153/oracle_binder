import { useEffect, useEffectEvent, useRef } from "react";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { useLanguage } from "../../app/AppProviders/LanguageContext.ts";
import { useTheme } from "../../app/AppProviders/ThemeContext.ts";
import { supabase } from "../../services/supabaseClient.ts";
import {
  isTheme,
  isUiLanguage,
  preferencesAtSignIn,
  type Preferences,
} from "./preferenceStorage.ts";

/** Creates or changes the signed-in user's row (user_id comes from its default, auth.uid()). */
async function saveToAccount(preferences: Preferences) {
  // A failed save is not shown: the choice still applies on this device and
  // the next change tries again.
  await supabase
    .from("user_preferences")
    .upsert(preferences, { onConflict: "user_id" });
}

/**
 * D-075: keeps the theme and language the same on every device of an
 * account. Renders nothing; mounted once inside AuthProvider.
 *
 * - At sign-in, the account's saved preferences win and replace this
 *   device's; an account without saved preferences gets this device's.
 * - While signed in, each change is saved to the account.
 *
 * `synced` remembers what the account holds, so a value that came from the
 * account is not written straight back.
 */
export default function PreferencesSync() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const userId = user?.id ?? null;
  const synced = useRef<{ userId: string; preferences: Preferences } | null>(null);

  // useEffectEvent: reads the current theme and language without making them
  // dependencies, so signing in runs this once, not on every change.
  const loadAccount = useEffectEvent(async (id: string, isCancelled: () => boolean) => {
    const { data, error } = await supabase
      .from("user_preferences")
      .select("language, theme")
      .eq("user_id", id)
      .maybeSingle();
    if (isCancelled() || error) return;

    const account =
      data && isTheme(data.theme) && isUiLanguage(data.language)
        ? { theme: data.theme, language: data.language }
        : null;
    const { use, save } = preferencesAtSignIn({ theme, language }, account);
    synced.current = { userId: id, preferences: use };
    setTheme(use.theme);
    setLanguage(use.language);
    if (save) await saveToAccount(use);
  });

  useEffect(() => {
    synced.current = null;
    if (!userId) return;
    let cancelled = false;
    void loadAccount(userId, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [userId]);

  useEffect(() => {
    const current = synced.current;
    // Not signed in, or the account is still loading: nothing to save yet.
    if (!userId || current?.userId !== userId) return;
    if (current.preferences.theme === theme && current.preferences.language === language) return;
    synced.current = { userId, preferences: { theme, language } };
    void saveToAccount({ theme, language });
  }, [userId, theme, language]);

  return null;
}

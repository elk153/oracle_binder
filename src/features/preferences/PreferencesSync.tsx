import { useEffect, useEffectEvent, useRef } from "react";
import { useAuth } from "../../app/AppProviders/AuthContext.ts";
import { useHandLayout } from "../../app/AppProviders/HandLayoutContext.ts";
import { useLanguage } from "../../app/AppProviders/LanguageContext.ts";
import { useTheme } from "../../app/AppProviders/ThemeContext.ts";
import { supabase } from "../../services/supabaseClient.ts";
import {
  DEFAULT_HAND_BREAKPOINT,
  DEFAULT_HAND_LAYOUT,
  isHandBreakpoint,
  isHandLayout,
  isTheme,
  isUiLanguage,
  preferencesAtSignIn,
  type Preferences,
} from "./preferenceStorage.ts";

/** Creates or changes the signed-in user's row (user_id comes from its default, auth.uid()). */
async function saveToAccount(preferences: Preferences) {
  // A failed save is not shown: the choice still applies on this device and
  // the next change tries again.
  const { theme, language, handLayout, handBreakpoint } = preferences;
  await supabase
    .from("user_preferences")
    .upsert(
      { theme, language, hand_layout: handLayout, hand_breakpoint: handBreakpoint },
      { onConflict: "user_id" },
    );
}

/**
 * D-075: keeps the theme and language (and, D-081, the hand layout; D-083,
 * the width where the hand switches) the
 * same on every device of an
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
  const { handLayout, setHandLayout, handBreakpoint, setHandBreakpoint } = useHandLayout();
  const userId = user?.id ?? null;
  const synced = useRef<{ userId: string; preferences: Preferences } | null>(null);

  // useEffectEvent: reads the current theme and language without making them
  // dependencies, so signing in runs this once, not on every change.
  const loadAccount = useEffectEvent(async (id: string, isCancelled: () => boolean) => {
    const { data, error } = await supabase
      .from("user_preferences")
      .select("language, theme, hand_layout, hand_breakpoint")
      .eq("user_id", id)
      .maybeSingle();
    if (isCancelled() || error) return;

    const account =
      data && isTheme(data.theme) && isUiLanguage(data.language)
        ? {
            theme: data.theme,
            language: data.language,
            handLayout: isHandLayout(data.hand_layout) ? data.hand_layout : DEFAULT_HAND_LAYOUT,
            handBreakpoint: isHandBreakpoint(data.hand_breakpoint)
              ? data.hand_breakpoint
              : DEFAULT_HAND_BREAKPOINT,
          }
        : null;
    const { use, save } = preferencesAtSignIn(
      { theme, language, handLayout, handBreakpoint },
      account,
    );
    synced.current = { userId: id, preferences: use };
    setTheme(use.theme);
    setLanguage(use.language);
    setHandLayout(use.handLayout);
    setHandBreakpoint(use.handBreakpoint);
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
    const { preferences } = current;
    if (
      preferences.theme === theme &&
      preferences.language === language &&
      preferences.handLayout === handLayout &&
      preferences.handBreakpoint === handBreakpoint
    ) {
      return;
    }
    const next = { theme, language, handLayout, handBreakpoint };
    synced.current = { userId, preferences: next };
    void saveToAccount(next);
  }, [userId, theme, language, handLayout, handBreakpoint]);

  return null;
}

/*
 * D-075: the user's theme and interface language (and, D-081, the layout of
 * the hand of the day on small screens; D-083, the width where it switches), kept on the device and
 * (when signed in) in the account's `user_preferences` row. These are the
 * pure rules: reading and writing the device copy safely, the first visit's
 * language, and who wins at sign-in. No React, so they are unit tested.
 */

export const THEMES = ["dark", "light"] as const;
export type ThemePreference = (typeof THEMES)[number];

/** The interface languages (D-075); the database check lists the same codes. */
export const UI_LANGUAGES = ["en", "fr", "nl", "de"] as const;
export type UiLanguage = (typeof UI_LANGUAGES)[number];

/** D-081: how the hand of the day is shown at 860 px and below; the database check lists the same values. */
export const HAND_LAYOUTS = ["carousel", "spotlight"] as const;
export type HandLayout = (typeof HAND_LAYOUTS)[number];

/**
 * D-083: the window width (px) at and below which Home shows the small-screen
 * hand (D-081) instead of the desktop fan: 620 to 1900 in steps of 40, 860 by
 * default. The database check lists the same rule.
 */
export const HAND_BREAKPOINT_MIN = 620;
export const HAND_BREAKPOINT_MAX = 1900;
export const HAND_BREAKPOINT_STEP = 40;
export const DEFAULT_HAND_BREAKPOINT = 860;

export const DEFAULT_THEME: ThemePreference = "dark";
export const DEFAULT_LANGUAGE: UiLanguage = "en";
export const DEFAULT_HAND_LAYOUT: HandLayout = "carousel";

/** localStorage keys: part of the public contract (persisted browser data). */
export const THEME_STORAGE_KEY = "oracle-binder.theme";
export const LANGUAGE_STORAGE_KEY = "oracle-binder.language";
export const HAND_LAYOUT_STORAGE_KEY = "oracle-binder.hand-layout";
export const HAND_BREAKPOINT_STORAGE_KEY = "oracle-binder.hand-breakpoint";

export type Preferences = {
  theme: ThemePreference;
  language: UiLanguage;
  handLayout: HandLayout;
  handBreakpoint: number;
};

export function isTheme(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEMES as readonly string[]).includes(value);
}

export function isUiLanguage(value: unknown): value is UiLanguage {
  return typeof value === "string" && (UI_LANGUAGES as readonly string[]).includes(value);
}

export function isHandLayout(value: unknown): value is HandLayout {
  return typeof value === "string" && (HAND_LAYOUTS as readonly string[]).includes(value);
}

/** D-083: a whole number of pixels in the range, on one of the 40 px steps. */
export function isHandBreakpoint(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= HAND_BREAKPOINT_MIN &&
    value <= HAND_BREAKPOINT_MAX &&
    (value - HAND_BREAKPOINT_MIN) % HAND_BREAKPOINT_STEP === 0
  );
}

type StorageLike = Pick<Storage, "getItem" | "setItem">;

/** The browser's localStorage, or null where it can't be used (private mode, tests). */
export function deviceStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** A stored value, or null when missing, unreadable or not one of `isValid`'s. */
export function readStored<T>(
  storage: StorageLike | null,
  key: string,
  isValid: (value: unknown) => value is T,
): T | null {
  try {
    const value = storage?.getItem(key) ?? null;
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}

/** D-083: the width saved on this device (stored as text), or null when missing or invalid. */
export function readStoredHandBreakpoint(storage: StorageLike | null): number | null {
  try {
    const text = storage?.getItem(HAND_BREAKPOINT_STORAGE_KEY) ?? null;
    if (text === null || !/^\d+$/.test(text)) return null;
    const value = Number(text);
    return isHandBreakpoint(value) ? value : null;
  } catch {
    return null;
  }
}

/** Saves a value; a full or blocked storage is ignored (the choice still applies now). */
export function writeStored(storage: StorageLike | null, key: string, value: string): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Nothing to do: the preference stays for this visit only.
  }
}

/**
 * The language of a first visit: the first of the browser's languages
 * (e.g. "fr-BE" → "fr") that the app offers, otherwise English.
 */
export function languageFromBrowser(browserLanguages: readonly string[]): UiLanguage {
  for (const tag of browserLanguages) {
    const base = tag.toLowerCase().split("-")[0];
    if (isUiLanguage(base)) return base;
  }
  return DEFAULT_LANGUAGE;
}

/** The language to start with: the one saved on this device, else the browser's. */
export function initialLanguage(): UiLanguage {
  return (
    readStored(deviceStorage(), LANGUAGE_STORAGE_KEY, isUiLanguage) ??
    languageFromBrowser(
      typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]),
    )
  );
}

/** Each interface language in its own name, for the language choice. */
export const UI_LANGUAGE_NAMES: Record<UiLanguage, string> = {
  en: "English",
  fr: "Français",
  nl: "Nederlands",
  de: "Deutsch",
};

/**
 * At sign-in: the account's saved preferences win and replace the device's;
 * an account without saved preferences takes the device's (`save: true`).
 */
export function preferencesAtSignIn(
  device: Preferences,
  account: Preferences | null,
): { use: Preferences; save: boolean } {
  return account ? { use: account, save: false } : { use: device, save: true };
}

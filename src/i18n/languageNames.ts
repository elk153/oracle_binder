import { languageNameOfCode } from "../features/cardLanguages.ts";

// Scryfall codes that are not BCP 47 language tags the browser knows.
const BCP47: Record<string, string> = { zhs: "zh-Hans", zht: "zh-Hant" };

/**
 * D-075: a card language's name in the interface language, e.g. "fr" →
 * "français" when the app is in French. The browser's Intl.DisplayNames does
 * the work; a code it does not know (Phyrexian, Quenya, Dwarvish) keeps the
 * app's English name. Only for display: Binder copies still store the
 * English name (cardLanguages.ts).
 */
export function displayLanguageName(code: string | null | undefined, uiLanguage: string): string | null {
  if (!code) return null;
  const english = languageNameOfCode(code);
  try {
    const names = new Intl.DisplayNames([uiLanguage], { type: "language", fallback: "none" });
    const name = names.of(BCP47[code] ?? code);
    if (name && name.toLowerCase() !== code.toLowerCase()) {
      return name.charAt(0).toLocaleUpperCase(uiLanguage) + name.slice(1);
    }
  } catch {
    // Unknown tag or no Intl support: use the English name.
  }
  return english ?? code;
}

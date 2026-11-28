import { useTranslation } from "react-i18next";
import { CARD_LANGUAGE_NAMES, languageCodeOfName } from "../cardLanguages.ts";
import { displayLanguageName } from "../../i18n/languageNames.ts";
import "../../locales/binder.ts";

/**
 * D-075: the label of a stored copy value in the interface language. Copy
 * details (acquisition type and format, condition, finish, language) are
 * stored as English text, so the database and other devices stay the same
 * whatever language is shown; only the label changes. A language name uses
 * the browser's name for it; a value the app does not know (typed earlier
 * or by an older version) is shown as stored.
 */
export default function useCopyValueLabel() {
  const { t, i18n } = useTranslation("binder");
  return (value: string): string => {
    const code = languageCodeOfName(value);
    if (code) return displayLanguageName(code, i18n.language) ?? value;
    const key = `values.${value}`;
    // The key is built from data, so it is checked at run time, not typed.
    return i18n.exists(key, { ns: "binder" }) ? t(key as "values.Other") : value;
  };
}

/**
 * D-075: the stored language names for a picker, French and English first
 * (as before), then the rest sorted by their name in the interface language,
 * so the list reads in order whatever language is showing.
 */
export function useLanguageOptions(): readonly string[] {
  const { i18n } = useTranslation();
  const label = useCopyValueLabel();
  const [first, second, ...rest] = CARD_LANGUAGE_NAMES;
  return [
    first,
    second,
    ...[...rest].sort((a, b) => label(a).localeCompare(label(b), i18n.language)),
  ];
}

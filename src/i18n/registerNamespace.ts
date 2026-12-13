import i18n from "i18next";

/**
 * D-075, D-097: adds one namespace's English strings. Called once per
 * namespace when the code that uses it loads (calling it again is harmless).
 * The other languages come in one file per language (loadLanguage.ts).
 * A later call merges its strings over the ones already there (deep, overwrite),
 * so when the dev server hot-reloads a namespace module after a JSON file
 * changed, the new keys are used instead of the first bundle staying in place.
 */
export function registerNamespace(namespace: string, english: object) {
  i18n.addResourceBundle("en", namespace, english, true, true);
}

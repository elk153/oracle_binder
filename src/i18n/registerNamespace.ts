import i18n from "i18next";
import type { UiLanguage } from "../features/preferences/preferenceStorage.ts";

/**
 * D-075: adds one namespace's strings in every language. Called once per
 * namespace when the code that uses it loads (calling it again is harmless).
 * A later call merges its strings over the ones already there (deep, overwrite),
 * so when the dev server hot-reloads a namespace module after a JSON file
 * changed, the new keys are used instead of the first bundle staying in place.
 */
export function registerNamespace(namespace: string, bundles: Record<UiLanguage, object>) {
  for (const [language, bundle] of Object.entries(bundles)) {
    i18n.addResourceBundle(language, namespace, bundle, true, true);
  }
}

import i18n from "i18next";
import type { UiLanguage } from "../features/preferences/preferenceStorage.ts";

/**
 * D-075: adds one namespace's strings in every language. Called once per
 * namespace when the code that uses it loads (calling it again is harmless).
 */
export function registerNamespace(namespace: string, bundles: Record<UiLanguage, object>) {
  for (const [language, bundle] of Object.entries(bundles)) {
    if (!i18n.hasResourceBundle(language, namespace)) {
      i18n.addResourceBundle(language, namespace, bundle);
    }
  }
}

import i18n from "i18next";
import type { UiLanguage } from "../features/preferences/preferenceStorage.ts";

type OtherLanguage = Exclude<UiLanguage, "en">;

/** One file per language with all its namespaces (src/locales/<language>/index.ts). */
const LOADERS: Record<OtherLanguage, () => Promise<{ default: Record<string, object> }>> = {
  fr: () => import("../locales/fr/index.ts"),
  nl: () => import("../locales/nl/index.ts"),
  de: () => import("../locales/de/index.ts"),
};

const loading = new Map<UiLanguage, Promise<void>>();

/**
 * D-097: downloads a language's strings once and adds them to i18next.
 * English is bundled (it is the fallback), so it resolves at once. A failed
 * download is tried again on the next call; until then English shows.
 */
export function loadLanguage(language: UiLanguage): Promise<void> {
  if (language === "en") return Promise.resolve();
  let pending = loading.get(language);
  if (!pending) {
    pending = LOADERS[language]().then(({ default: namespaces }) => {
      for (const [namespace, strings] of Object.entries(namespaces)) {
        i18n.addResourceBundle(language, namespace, strings, true, true);
      }
    });
    pending.catch(() => loading.delete(language));
    loading.set(language, pending);
  }
  return pending;
}

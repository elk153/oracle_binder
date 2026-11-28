/*
 * D-075: translation setup (i18next with react-i18next).
 *
 * - Strings live in src/locales/<language>/<namespace>.json. English is the
 *   source and the fallback: a key missing in another language shows the
 *   English text.
 * - `common` (navbar, errors, notifications, selection) and `glossary` are
 *   loaded here, at startup. Each feature registers its own namespace with
 *   `registerNamespace` when its code loads (see src/locales/*.ts), so a
 *   lazy page brings its strings with it.
 * - `glossary` holds words chosen once per language (game terms, idioms).
 *   Other strings use them by nesting, e.g. "Add to $t(glossary:binder)",
 *   so changing a glossary word changes every sentence that uses it.
 *   Binder, Deck, Proxy and Mulligan stay English in every language.
 *
 * LanguageProvider calls i18n.changeLanguage when the user picks a language.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { initialLanguage } from "../features/preferences/preferenceStorage.ts";
import { registerNamespace } from "./registerNamespace.ts";
import commonEn from "../locales/en/common.json";
import commonFr from "../locales/fr/common.json";
import commonNl from "../locales/nl/common.json";
import commonDe from "../locales/de/common.json";
import glossaryEn from "../locales/en/glossary.json";
import glossaryFr from "../locales/fr/glossary.json";
import glossaryNl from "../locales/nl/glossary.json";
import glossaryDe from "../locales/de/glossary.json";

void i18n.use(initReactI18next).init({
  lng: initialLanguage(),
  fallbackLng: "en",
  defaultNS: "common",
  ns: ["common", "glossary"],
  resources: {},
  // React already escapes text it renders.
  interpolation: { escapeValue: false },
  // All strings are bundled: init and language changes finish at once.
  initAsync: false,
  react: { useSuspense: false },
});

registerNamespace("common", { en: commonEn, fr: commonFr, nl: commonNl, de: commonDe });
registerNamespace("glossary", { en: glossaryEn, fr: glossaryFr, nl: glossaryNl, de: glossaryDe });

export default i18n;

/*
 * D-075: translation setup (i18next with react-i18next).
 *
 * - Strings live in src/locales/<language>/<namespace>.json. English is the
 *   source and the fallback: a key missing in another language shows the
 *   English text.
 * - English is in the main bundle: `common` (navbar, errors, notifications,
 *   selection) and `glossary` are registered here, at startup; each feature
 *   registers its own namespace with `registerNamespace` when its code loads
 *   (see src/locales/*.ts), so a lazy page brings its strings with it.
 * - French, Dutch and German are one file per language with every namespace,
 *   downloaded only when chosen (D-097, loadLanguage.ts): main.tsx waits for
 *   it before the first render, LanguageProvider before switching.
 * - `glossary` holds words chosen once per language (game terms, idioms).
 *   Other strings use them by nesting, e.g. "Add to $t(glossary:binder)",
 *   so changing a glossary word changes every sentence that uses it.
 *   Binder, Deck, Proxy and Mulligan stay English in every language.
 *
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { initialLanguage } from "../features/preferences/preferenceStorage.ts";
import { registerNamespace } from "./registerNamespace.ts";
import commonEn from "../locales/en/common.json";
import glossaryEn from "../locales/en/glossary.json";

void i18n.use(initReactI18next).init({
  lng: initialLanguage(),
  fallbackLng: "en",
  defaultNS: "common",
  ns: ["common", "glossary"],
  resources: {},
  // React already escapes text it renders.
  interpolation: { escapeValue: false },
  // English is bundled, so init finishes at once; other languages are
  // loaded before they are used (loadLanguage.ts).
  initAsync: false,
  react: { useSuspense: false },
});

registerNamespace("common", commonEn);
registerNamespace("glossary", glossaryEn);

export default i18n;

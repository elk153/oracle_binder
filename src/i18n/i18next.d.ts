// D-075: typed translation keys. TypeScript reads the English files, so
// t("nav.home") is checked and a mistyped key fails `npm run typecheck`.
import "i18next";
import type auth from "../locales/en/auth.json";
import type binder from "../locales/en/binder.json";
import type cards from "../locales/en/cards.json";
import type common from "../locales/en/common.json";
import type decks from "../locales/en/decks.json";
import type filters from "../locales/en/filters.json";
import type forms from "../locales/en/forms.json";
import type glossary from "../locales/en/glossary.json";
import type preferences from "../locales/en/preferences.json";
import type scan from "../locales/en/scan.json";
import type search from "../locales/en/search.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      auth: typeof auth;
      binder: typeof binder;
      cards: typeof cards;
      common: typeof common;
      decks: typeof decks;
      filters: typeof filters;
      forms: typeof forms;
      glossary: typeof glossary;
      preferences: typeof preferences;
      scan: typeof scan;
      search: typeof search;
    };
  }
}

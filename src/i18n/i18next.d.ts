// D-075: typed translation keys. TypeScript reads the English files, so
// t("nav.home") is checked and a mistyped key fails `npm run typecheck`.
import "i18next";
import type auth from "../locales/en/auth.json";
import type common from "../locales/en/common.json";
import type glossary from "../locales/en/glossary.json";
import type preferences from "../locales/en/preferences.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      auth: typeof auth;
      common: typeof common;
      glossary: typeof glossary;
      preferences: typeof preferences;
    };
  }
}

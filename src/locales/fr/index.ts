// D-097: every French string, in one file that loadLanguage() (src/i18n)
// downloads when French is the interface language.
import type { CustomTypeOptions } from "i18next";
import auth from "./auth.json";
import binder from "./binder.json";
import cards from "./cards.json";
import common from "./common.json";
import decks from "./decks.json";
import filters from "./filters.json";
import forms from "./forms.json";
import glossary from "./glossary.json";
import preferences from "./preferences.json";
import scan from "./scan.json";
import search from "./search.json";

export default {
  auth,
  binder,
  cards,
  common,
  decks,
  filters,
  forms,
  glossary,
  preferences,
  scan,
  search,
} satisfies Record<keyof CustomTypeOptions["resources"], object>;

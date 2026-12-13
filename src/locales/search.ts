// D-075: the "search" strings in English, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/search.json";

registerNamespace("search", en);

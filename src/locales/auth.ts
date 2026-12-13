// D-075: the "auth" strings in English, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/auth.json";

registerNamespace("auth", en);

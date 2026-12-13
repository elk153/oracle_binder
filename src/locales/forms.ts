// D-096: the "forms" strings in English (validation messages of the
// shared form kit), registered when this module is
// imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/forms.json";

registerNamespace("forms", en);

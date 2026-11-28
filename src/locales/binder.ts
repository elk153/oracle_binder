// D-075: the "binder" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/binder.json";
import fr from "./fr/binder.json";
import nl from "./nl/binder.json";
import de from "./de/binder.json";

registerNamespace("binder", { en, fr, nl, de });

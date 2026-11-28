// D-075: the "preferences" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/preferences.json";
import fr from "./fr/preferences.json";
import nl from "./nl/preferences.json";
import de from "./de/preferences.json";

registerNamespace("preferences", { en, fr, nl, de });

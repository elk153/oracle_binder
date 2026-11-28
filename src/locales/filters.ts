// D-075: the "filters" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/filters.json";
import fr from "./fr/filters.json";
import nl from "./nl/filters.json";
import de from "./de/filters.json";

registerNamespace("filters", { en, fr, nl, de });

// D-075: the "search" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/search.json";
import fr from "./fr/search.json";
import nl from "./nl/search.json";
import de from "./de/search.json";

registerNamespace("search", { en, fr, nl, de });

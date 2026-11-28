// D-075: the "decks" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/decks.json";
import fr from "./fr/decks.json";
import nl from "./nl/decks.json";
import de from "./de/decks.json";

registerNamespace("decks", { en, fr, nl, de });

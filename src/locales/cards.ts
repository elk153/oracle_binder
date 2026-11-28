// D-075: the "cards" strings (card browser, tile, details, favorites) in
// every language, registered when this module is imported.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/cards.json";
import fr from "./fr/cards.json";
import nl from "./nl/cards.json";
import de from "./de/cards.json";

registerNamespace("cards", { en, fr, nl, de });

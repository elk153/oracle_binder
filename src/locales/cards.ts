// D-075: the "cards" strings (card browser, tile, details, favorites) in
// English, registered when this module is imported.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/cards.json";

registerNamespace("cards", en);

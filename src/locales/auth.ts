// D-075: the "auth" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/auth.json";
import fr from "./fr/auth.json";
import nl from "./nl/auth.json";
import de from "./de/auth.json";

registerNamespace("auth", { en, fr, nl, de });

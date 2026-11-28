// D-075: the "scan" strings in every language, registered when this module
// is imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/scan.json";
import fr from "./fr/scan.json";
import nl from "./nl/scan.json";
import de from "./de/scan.json";

registerNamespace("scan", { en, fr, nl, de });

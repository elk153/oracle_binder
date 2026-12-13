// D-096: the "forms" strings in every language (validation messages of the
// shared form kit and the bottom sheet), registered when this module is
// imported by the code that uses them.
import { registerNamespace } from "../i18n/registerNamespace.ts";
import en from "./en/forms.json";
import fr from "./fr/forms.json";
import nl from "./nl/forms.json";
import de from "./de/forms.json";

registerNamespace("forms", { en, fr, nl, de });

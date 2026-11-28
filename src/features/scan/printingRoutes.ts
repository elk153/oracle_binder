import { languageCodeOfPrinted } from "../cardLanguages.ts";
import type { CollectorLine } from "./parseCollectorLine.ts";

/**
 * D-074: the Scryfall routes to try, in order, for a set code and collector
 * number read on a card.
 *
 * When the line also shows a non-English language (e.g. "DMU • FR"), the
 * printing in that language is asked first (/cards/:code/:number/:lang), so
 * the copy gets the card the user holds. Scryfall answers 404 when it has
 * no such printing; the English printing (/cards/:code/:number) is then the
 * fallback. Pure, so it is unit tested.
 */
export function printingRoutes(
  line: Pick<CollectorLine, "setCode" | "collectorNumber">,
  printedLanguage: string | null,
): string[] {
  const english = `cards/${encodeURIComponent(line.setCode)}/${encodeURIComponent(line.collectorNumber)}`;
  const code = languageCodeOfPrinted(printedLanguage);
  return code && code !== "en" ? [`${english}/${code}`, english] : [english];
}

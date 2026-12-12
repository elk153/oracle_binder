import i18n from "i18next";
import { ScryfallError } from "../../services/scryfallFetch.ts";
import "../../locales/scan.ts";
import { useQuery } from "@tanstack/react-query";
import createApiClient from "../../services/createApiClient.ts";
import type { ApiRecord } from "../../services/createApiClient.ts";
import { isCardBrowserCard } from "../card-browser/types.ts";
import type { CardBrowserCard } from "../card-browser/types.ts";
import type { CollectorLine } from "./parseCollectorLine.ts";
import { printingRoutes } from "./printingRoutes.ts";

// Stage 2b of the recognition pipeline (D-062): look the reading up on
// Scryfall.
// - A set code and collector number: /cards/:code/:number returns exactly
//   one printing, or 404 when the reading was wrong. With a non-English
//   language read on the line, that language's printing is asked first and
//   the English one is the fallback (D-074, printingRoutes.ts).
// - A card name (name fallback, D-065 step 2): /cards/named?exact= returns
//   one printing of that card (Scryfall's default, usually the newest); the
//   user then picks the printing they hold.

const scryfallClient = createApiClient("https://api.scryfall.com");

export type PrintingLookup =
  | { status: "idle" } // nothing to look up
  | { status: "loading" }
  | { status: "found"; card: CardBrowserCard }
  | { status: "not-found" } // no such printing: most likely a misread
  | { status: "error"; message: string };

// createApiClient throws "[API error] 404 — …" for a missing printing.
// Scryfall answers 404 for a printing it does not have (D-090: checked on
// the status, not on the message text).
function isNotFound(error: Error): boolean {
  return error instanceof ScryfallError && error.status === 404;
}

// `language` is the printed code read after the set code (D-066), or null.
export type LookupRequest =
  | { line: CollectorLine; language: string | null }
  | { name: string }
  | null;

const FALLBACK_GAP_MS = 100;

export default function usePrintingLookup(request: LookupRequest): PrintingLookup {
  const routes = !request
    ? []
    : "line" in request
      ? printingRoutes(request.line, request.language)
      : ["cards/named"];
  // The first route names the query, so the language printing and the
  // English one are cached apart.
  const route = routes[0] ?? null;
  const params = request && "name" in request ? { exact: request.name } : {};

  const query = useQuery<ApiRecord[], Error>({
    // Same key shape as useScryfallCardsSearch, so the printing is cached
    // and shared: scanning the same card again needs no new request.
    queryKey: ["scryfallCards", route, params, 0],
    queryFn: async ({ signal }) => {
      for (const [index, path] of routes.entries()) {
        if (index > 0) await new Promise((resolve) => setTimeout(resolve, FALLBACK_GAP_MS));
        try {
          return await scryfallClient.fetchData(path, params, signal);
        } catch (error) {
          // Only "no such printing" moves on to the next route.
          const isLast = index === routes.length - 1;
          if (isLast || !(error instanceof Error) || !isNotFound(error)) throw error;
        }
      }
      throw new Error("No route to look up.");
    },
    enabled: route !== null,
    staleTime: 1000 * 86400,
    // A misread gives a 404; retrying it (3 times by default) would only add
    // requests. Scryfall asks clients to keep request volume low.
    retry: false,
  });

  if (route === null) {
    return { status: "idle" };
  }
  if (query.isPending) {
    return { status: "loading" };
  }
  if (query.isError) {
    return isNotFound(query.error)
      ? { status: "not-found" }
      : { status: "error", message: query.error.message };
  }
  const card = query.data[0];
  return isCardBrowserCard(card)
    ? { status: "found", card }
    : { status: "error", message: i18n.t("scan:errors.unexpectedCard") };
}

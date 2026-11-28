import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import fetchScryfallPages from "../../services/fetchScryfallPages.ts";
import { isCardBrowserCard } from "./types.ts";
import type { CardBrowserCard } from "./types.ts";

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const NO_PRINTS: unknown[] = [];

/**
 * D-074: Scryfall's printings list leaves out other languages unless
 * `include_multilingual=true` is added. Returns the URL unchanged when it
 * can't be parsed.
 */
export function withAllLanguages(uri: string | undefined): string | undefined {
  if (!uri) return uri;
  try {
    const url = new URL(uri);
    url.searchParams.set("include_multilingual", "true");
    return url.toString();
  } catch {
    return uri;
  }
}

/**
 * D-074: every printing of a card in every language, read over all pages
 * once and cached (shared by the details overlay and the scanner's
 * "Change printing"). Pass no URL to load nothing.
 *
 * Not a "fetchedUrl" key on purpose: those are saved in localStorage, and a
 * list of several hundred printings would fill it.
 */
export default function useCardPrintings(printsSearchUri: string | undefined) {
  const url = withAllLanguages(printsSearchUri);
  const query = useQuery({
    queryKey: ["cardPrintings", url],
    queryFn: ({ signal }) => {
      if (!url) throw new Error("This card has no printings URL.");
      return fetchScryfallPages(url, { signal });
    },
    enabled: Boolean(url),
    staleTime: DAY_IN_MS,
  });
  const values = query.data?.data ?? NO_PRINTS;
  const invalid = values.some((value) => !isCardBrowserCard(value));
  const prints = useMemo<CardBrowserCard[]>(
    () => (invalid ? [] : values.filter(isCardBrowserCard)),
    [invalid, values],
  );
  return {
    prints,
    /** Scryfall returned something that is not a card. */
    invalid,
    isLoading: query.isLoading,
    error: query.error,
    truncated: query.data?.truncated ?? false,
    totalCards: query.data?.totalCards ?? null,
  };
}

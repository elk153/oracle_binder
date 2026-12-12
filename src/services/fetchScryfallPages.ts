/*
 * D-074: reads every page of a Scryfall list (e.g. a card's printings in all
 * languages, which often passes Scryfall's 175 cards per page: Sol Ring has
 * over 400). Pages are read one after another, at most `maxPages` of them,
 * so a card with thousands of printings (basic lands) costs a bounded number
 * of requests. The app-wide Scryfall queue (scryfallFetch.ts, D-090) spaces
 * the requests.
 */

import scryfallFetch, { type ScryfallJson } from "./scryfallFetch.ts";

// D-088: next_page comes from the response, so it is followed only when it
// points at Scryfall's API. Anything else ends the reading, as if the page
// limit were reached.
const SCRYFALL_API = "https://api.scryfall.com/";
export const DEFAULT_MAX_PAGES = 10;

export type ScryfallPages = {
  data: unknown[];
  /** Scryfall's `total_cards`, or null when the list does not say. */
  totalCards: number | null;
  /** True when pages were left unread because of `maxPages`. */
  truncated: boolean;
};

type Options = {
  signal?: AbortSignal;
  maxPages?: number;
  /** For tests: replaces scryfallFetch (the queue and the HTTP request). */
  fetchJson?: (url: string, signal?: AbortSignal) => Promise<ScryfallJson>;
};

export default async function fetchScryfallPages(
  firstUrl: string,
  {
    signal,
    maxPages = DEFAULT_MAX_PAGES,
    fetchJson = (url, requestSignal) => scryfallFetch(url, { signal: requestSignal }),
  }: Options = {},
): Promise<ScryfallPages> {
  const data: unknown[] = [];
  let totalCards: number | null = null;
  let url: string | null = firstUrl;

  for (let page = 0; url && page < maxPages; page += 1) {
    const json = await fetchJson(url, signal);
    if (!Array.isArray(json.data)) {
      throw new Error("[API error] Response did not contain a data list");
    }

    data.push(...json.data);
    if (typeof json.total_cards === "number") totalCards = json.total_cards;
    const nextPage =
      json.has_more === true && typeof json.next_page === "string" ? json.next_page : null;
    if (nextPage !== null && !nextPage.startsWith(SCRYFALL_API)) {
      return { data, totalCards, truncated: true };
    }
    url = nextPage;
  }

  return { data, totalCards, truncated: url !== null };
}

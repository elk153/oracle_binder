import fetchScryfallCards, {
  SCRYFALL_COLLECTION_LIMIT,
  type ScryfallCardRecord,
} from "./fetchScryfallCards.ts";

// Batches of 75 ids, one after another. The app-wide Scryfall queue
// (scryfallFetch.ts, D-090) spaces the requests.

export default async function fetchScryfallCardsForIds(
  ids: string[],
  signal: AbortSignal,
): Promise<ScryfallCardRecord[]> {
  const uniqueIds = [...new Set(ids)];
  const cards: ScryfallCardRecord[] = [];

  for (let offset = 0; offset < uniqueIds.length; offset += SCRYFALL_COLLECTION_LIMIT) {
    if (signal.aborted) {
      throw new DOMException("The Scryfall collection request was aborted.", "AbortError");
    }

    cards.push(
      ...(await fetchScryfallCards(
        uniqueIds.slice(offset, offset + SCRYFALL_COLLECTION_LIMIT),
        signal,
      )),
    );
  }

  return cards;
}

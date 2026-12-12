import type { ApiRecord } from "./createApiClient.ts";
import scryfallFetch from "./scryfallFetch.ts";

const SCRYFALL_COLLECTION_URL = "https://api.scryfall.com/cards/collection";
export const SCRYFALL_COLLECTION_LIMIT = 75;

export type ScryfallCardRecord = ApiRecord & {
  id: string;
};

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScryfallCardRecord(value: unknown): value is ScryfallCardRecord {
  return isRecord(value) && typeof value.id === "string";
}

export default async function fetchScryfallCards(
  ids: string[],
  signal: AbortSignal,
): Promise<ScryfallCardRecord[]> {
  if (ids.length > SCRYFALL_COLLECTION_LIMIT) {
    throw new Error("A Scryfall collection request cannot contain more than 75 cards.");
  }

  if (ids.length === 0) return [];

  const json = await scryfallFetch(SCRYFALL_COLLECTION_URL, {
    signal,
    body: { identifiers: ids.map((id) => ({ id })) },
  });

  if (
    json.object !== "list" ||
    !Array.isArray(json.data) ||
    !json.data.every(isScryfallCardRecord)
  ) {
    throw new Error("Scryfall returned collection data in an unexpected format.");
  }

  return json.data;
}

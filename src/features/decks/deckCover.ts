/**
 * D-082: which deck entry is shown as the deck's cover.
 *
 * Pure (no React, no fetching), so `tests/decks/deckCover.test.ts` can run it
 * with `node:test`.
 */

/** The parts of a deck entry the cover rules read. */
export type CoverEntry = {
  scryfall_id: string;
  created_at: string;
};

type CoverFace = {
  type_line?: string;
  oracle_text?: string;
};

/** The parts of a Scryfall card the cover rules read. */
export type CoverCard = CoverFace & {
  rarity?: string;
  card_faces?: CoverFace[];
};

// Special and bonus are not listed, so they rank below common (0).
const RARITY_RANK: Record<string, number> = {
  common: 1,
  uncommon: 2,
  rare: 3,
  mythic: 4,
};

const COMMANDER_TYPES = ["Creature", "Vehicle", "Spacecraft"];

/**
 * A card that can lead the deck: its front face is a legendary creature,
 * Vehicle or Spacecraft, or its front face says it "can be your commander".
 * Only the front face counts on double-faced cards.
 */
export function isCommanderCandidate(card: CoverCard): boolean {
  const front = card.card_faces?.[0] ?? card;
  const typeWords = (front.type_line ?? "").split(/[\s—-]+/);
  const isLegendaryCommanderType =
    typeWords.includes("Legendary") &&
    COMMANDER_TYPES.some((type) => typeWords.includes(type));
  return (
    isLegendaryCommanderType ||
    /can be your commander/i.test(front.oracle_text ?? "")
  );
}

function rarityRank(card: CoverCard): number {
  return RARITY_RANK[card.rarity ?? ""] ?? 0;
}

/**
 * The deck's cover: the entry the user chose (`decks.cover_card_id`) while it
 * is still in the deck and its card is loaded, otherwise the automatic cover.
 * The chosen entry can briefly be missing (removed with an undo window, or
 * moved), so the fallback is checked here and not only in the database.
 */
export function getDeckCover<TEntry extends CoverEntry & { id: string }>(
  deck: { cover_card_id: string | null },
  entries: readonly TEntry[],
  cardsById: ReadonlyMap<string, CoverCard>,
): TEntry | undefined {
  const chosen = entries.find((entry) => entry.id === deck.cover_card_id);
  if (chosen && cardsById.has(chosen.scryfall_id)) return chosen;
  return getAutomaticDeckCover(entries, cardsById);
}

/**
 * The automatic cover: the rarest commander candidate; when the deck has
 * none, the rarest card. A tie goes to the entry added first. Entries whose
 * card is not loaded are skipped.
 */
export function getAutomaticDeckCover<TEntry extends CoverEntry>(
  entries: readonly TEntry[],
  cardsById: ReadonlyMap<string, CoverCard>,
): TEntry | undefined {
  const loaded = entries.flatMap((entry) => {
    const card = cardsById.get(entry.scryfall_id);
    return card ? [{ entry, card }] : [];
  });
  const candidates = loaded.filter(({ card }) => isCommanderCandidate(card));
  const pool = candidates.length > 0 ? candidates : loaded;
  return [...pool].sort(
    (left, right) =>
      rarityRank(right.card) - rarityRank(left.card) ||
      left.entry.created_at.localeCompare(right.entry.created_at),
  )[0]?.entry;
}

// D-082: the automatic deck cover.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getAutomaticDeckCover,
  getDeckCover,
  isCommanderCandidate,
  type CoverCard,
} from "../../src/features/decks/deckCover.ts";

function entry(id: string, createdAt: string) {
  return { id: `entry-${id}`, scryfall_id: id, created_at: createdAt };
}

test("legendary creatures, Vehicles and Spacecraft are commander candidates", () => {
  assert.equal(isCommanderCandidate({ type_line: "Legendary Creature — Elf Druid" }), true);
  assert.equal(isCommanderCandidate({ type_line: "Legendary Artifact — Vehicle" }), true);
  assert.equal(isCommanderCandidate({ type_line: "Legendary Artifact — Spacecraft" }), true);
  assert.equal(isCommanderCandidate({ type_line: "Legendary Artifact Creature — Golem" }), true);
});

test("other legendary cards and non-legendary creatures are not candidates", () => {
  assert.equal(isCommanderCandidate({ type_line: "Legendary Land" }), false);
  assert.equal(isCommanderCandidate({ type_line: "Legendary Sorcery" }), false);
  assert.equal(isCommanderCandidate({ type_line: "Creature — Elf Druid" }), false);
  assert.equal(isCommanderCandidate({ type_line: "Artifact — Vehicle" }), false);
  assert.equal(isCommanderCandidate({}), false);
});

test("a card that says it can be your commander is a candidate", () => {
  assert.equal(
    isCommanderCandidate({
      type_line: "Legendary Planeswalker — Teferi",
      oracle_text: "+1: Draw a card.\nTeferi can be your commander.",
    }),
    true,
  );
});

test("only the front face of a double-faced card counts", () => {
  const transformsIntoLegend: CoverCard = {
    type_line: "Creature — Human // Legendary Creature — Werewolf",
    card_faces: [
      { type_line: "Creature — Human" },
      { type_line: "Legendary Creature — Werewolf" },
    ],
  };
  const legendOnFront: CoverCard = {
    card_faces: [
      { type_line: "Legendary Creature — Human Wizard" },
      { type_line: "Legendary Planeswalker — Jace" },
    ],
  };
  assert.equal(isCommanderCandidate(transformsIntoLegend), false);
  assert.equal(isCommanderCandidate(legendOnFront), true);
});

test("the rarest commander candidate wins over a rarer non-candidate", () => {
  const cards = new Map<string, CoverCard>([
    ["sorcery", { rarity: "mythic", type_line: "Sorcery" }],
    ["legend", { rarity: "uncommon", type_line: "Legendary Creature — Elf" }],
    ["rare-legend", { rarity: "rare", type_line: "Legendary Creature — Elf" }],
  ]);
  const entries = [
    entry("sorcery", "2026-01-01"),
    entry("legend", "2026-01-02"),
    entry("rare-legend", "2026-01-03"),
  ];
  assert.equal(getAutomaticDeckCover(entries, cards)?.scryfall_id, "rare-legend");
});

test("without a candidate, the rarest card wins; special and bonus rank below common", () => {
  const cards = new Map<string, CoverCard>([
    ["special", { rarity: "special", type_line: "Instant" }],
    ["common", { rarity: "common", type_line: "Instant" }],
    ["bonus", { rarity: "bonus", type_line: "Instant" }],
  ]);
  const entries = [
    entry("special", "2026-01-01"),
    entry("common", "2026-01-02"),
    entry("bonus", "2026-01-03"),
  ];
  assert.equal(getAutomaticDeckCover(entries, cards)?.scryfall_id, "common");
});

test("a tie goes to the entry added first; unloaded cards are skipped", () => {
  const cards = new Map<string, CoverCard>([
    ["late", { rarity: "mythic", type_line: "Legendary Creature — Dragon" }],
    ["early", { rarity: "mythic", type_line: "Legendary Creature — Dragon" }],
  ]);
  const entries = [
    entry("missing", "2025-01-01"),
    entry("late", "2026-02-01"),
    entry("early", "2026-01-01"),
  ];
  assert.equal(getAutomaticDeckCover(entries, cards)?.scryfall_id, "early");
  assert.equal(getAutomaticDeckCover([entry("missing", "2025-01-01")], cards), undefined);
});

test("the chosen cover wins while it is in the deck; otherwise the automatic cover", () => {
  const cards = new Map<string, CoverCard>([
    ["legend", { rarity: "mythic", type_line: "Legendary Creature — Dragon" }],
    ["land", { rarity: "common", type_line: "Basic Land — Forest" }],
  ]);
  const entries = [entry("legend", "2026-01-01"), entry("land", "2026-01-02")];
  assert.equal(
    getDeckCover({ cover_card_id: "entry-land" }, entries, cards)?.scryfall_id,
    "land",
  );
  assert.equal(getDeckCover({ cover_card_id: null }, entries, cards)?.scryfall_id, "legend");
  assert.equal(
    getDeckCover({ cover_card_id: "entry-removed" }, entries, cards)?.scryfall_id,
    "legend",
  );
});

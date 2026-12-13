// D-074: reading every page of a Scryfall list.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"

import { test } from "node:test";
import assert from "node:assert/strict";
import fetchScryfallPages from "../../src/services/fetchScryfallPages.ts";

/** A fake Scryfall: `pages` lists the card ids on each page. */
function fakeScryfall(pages: string[][]) {
  const requested: string[] = [];
  const fetchJson = async (url: string) => {
    requested.push(url);
    const index = Number(new URL(url).searchParams.get("page") ?? "1") - 1;
    const hasMore = index < pages.length - 1;
    return {
      object: "list",
      total_cards: pages.flat().length,
      has_more: hasMore,
      ...(hasMore ? { next_page: `https://api.scryfall.com/cards?page=${index + 2}` } : {}),
      data: pages[index].map((id) => ({ id })),
    };
  };
  return { fetchJson, requested };
}

/** One page with more to come, whose next_page is `nextPage`. */
function onePageThen(nextPage: string) {
  const requested: string[] = [];
  const fetchJson = async (url: string) => {
    requested.push(url);
    return { object: "list", has_more: true, next_page: nextPage, data: [{ id: "a" }] };
  };
  return { fetchJson, requested };
}

// D-088: next_page comes from the response; only Scryfall's API is followed.
for (const nextPage of [
  "https://evil.example/cards?page=2",
  "https://api.scryfall.com.evil.example/cards?page=2",
  "http://api.scryfall.com/cards?page=2",
]) {
  test(`does not follow next_page ${nextPage}`, async () => {
    const { fetchJson, requested } = onePageThen(nextPage);
    const result = await fetchScryfallPages("https://api.scryfall.com/cards", {
      fetchJson,
    });
    assert.deepEqual(result.data, [{ id: "a" }]);
    assert.equal(result.truncated, true);
    assert.deepEqual(requested, ["https://api.scryfall.com/cards"]);
  });
}

test("follows next_page until the last page", async () => {
  const { fetchJson, requested } = fakeScryfall([["a", "b"], ["c"], ["d"]]);
  const result = await fetchScryfallPages("https://api.scryfall.com/cards", { fetchJson });
  assert.deepEqual(result.data, [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }]);
  assert.equal(result.totalCards, 4);
  assert.equal(result.truncated, false);
  assert.equal(requested.length, 3);
});

test("stops at maxPages and says the list was cut", async () => {
  const { fetchJson, requested } = fakeScryfall([["a"], ["b"], ["c"]]);
  const result = await fetchScryfallPages("https://api.scryfall.com/cards", {
    fetchJson,
    maxPages: 2,
  });
  assert.deepEqual(result.data, [{ id: "a" }, { id: "b" }]);
  assert.equal(result.totalCards, 3);
  assert.equal(result.truncated, true);
  assert.equal(requested.length, 2);
});

test("a response without a data list throws; Scryfall errors pass through", async () => {
  await assert.rejects(
    fetchScryfallPages("https://api.scryfall.com/cards", { fetchJson: async () => ({ object: "list" }) }),
    /data list/,
  );
  const unavailable = new Error("Scryfall API error: 503 Service Unavailable");
  await assert.rejects(
    fetchScryfallPages("https://api.scryfall.com/cards", {
      fetchJson: async () => {
        throw unavailable;
      },
    }),
    (error) => error === unavailable,
  );
});

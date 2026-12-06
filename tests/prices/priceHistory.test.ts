import assert from "node:assert/strict";
import test from "node:test";
import {
  dayToIsoDate,
  decodeRecord,
  isoDateToDay,
  readPriceHistory,
  shardBaseFromSite,
  shardPath,
  summarizeHistory,
} from "../../src/features/prices/priceHistory.ts";

const SITE = "https://example.test/history/";

test("dates convert to and from days since 1970-01-01", () => {
  assert.equal(isoDateToDay("2026-07-15"), 20649);
  assert.equal(dayToIsoDate(20793), "2026-12-06");
  assert.equal(isoDateToDay("6 Dec 2026"), null);
  assert.equal(isoDateToDay(undefined), null);
});

test("shardPath uses the first three characters of the Scryfall id", () => {
  assert.equal(shardPath("BD8FA327-dd41-4737-8f19-2cf5eb1f7cdd"), "s/bd8.json.gz");
});

test("shardBaseFromSite reads the shard location", () => {
  assert.equal(shardBaseFromSite({ v: 1, shards: "" }, SITE), SITE);
  assert.equal(shardBaseFromSite({ v: 1 }, SITE), SITE);
  assert.equal(
    shardBaseFromSite({ v: 1, shards: "https://cdn.test/s" }, SITE),
    "https://cdn.test/s/",
  );
  assert.equal(shardBaseFromSite({ v: 2, shards: "" }, SITE), null);
  assert.equal(shardBaseFromSite(null, SITE), null);
});

test("decodeRecord holds each change until the next and keeps null gaps", () => {
  assert.deepEqual(decodeRecord([100, 104, [0, 5], [2, null], [3, 7]]), [
    { day: 100, cents: 5 },
    { day: 101, cents: 5 },
    { day: 102, cents: null },
    { day: 103, cents: 7 },
    { day: 104, cents: 7 },
  ]);
});

test("decodeRecord rejects malformed records", () => {
  assert.equal(decodeRecord(undefined), null);
  assert.equal(decodeRecord([5, 4]), null);
  assert.equal(decodeRecord([1, 3, [0, "5"]]), null);
  assert.equal(decodeRecord([1, 3, [0]]), null);
});

const shard = {
  _: { v: 1, asOf: "2026-12-06", newDays: {} },
  "abc-1": {
    // From 2026-12-01 (20788) to 2026-12-06 (20793).
    "cm.n": [20788, 20793, [0, null], [1, 400], [3, 350], [5, null]],
    "cm.f": [20788, 20793, [0, null]],
  },
};

test("readPriceHistory trims days without data at both ends", () => {
  assert.deepEqual(readPriceHistory(shard, "abc-1", "cm.n"), {
    asOfDay: 20793,
    points: [
      { day: 20789, cents: 400 },
      { day: 20790, cents: 400 },
      { day: 20791, cents: 350 },
      { day: 20792, cents: 350 },
    ],
  });
});

test("readPriceHistory keeps only the last days up to asOf", () => {
  const history = readPriceHistory(shard, "abc-1", "cm.n", 3);
  assert.deepEqual(history?.points.map((point) => point.day), [20791, 20792]);
});

test("readPriceHistory returns null without a usable series", () => {
  assert.equal(readPriceHistory(shard, "abc-1", "cm.f"), null);
  assert.equal(readPriceHistory(shard, "missing", "cm.n"), null);
  assert.equal(readPriceHistory({ ...shard, _: { v: 2, asOf: "2026-12-06" } }, "abc-1", "cm.n"), null);
  assert.equal(readPriceHistory("nope", "abc-1", "cm.n"), null);
});

test("summarizeHistory finds low, high and the change, ignoring gaps", () => {
  const summary = summarizeHistory([
    { day: 1, cents: 400 },
    { day: 2, cents: null },
    { day: 3, cents: 300 },
    { day: 4, cents: 500 },
  ]);
  assert.deepEqual(summary, {
    low: { day: 3, cents: 300 },
    high: { day: 4, cents: 500 },
    first: { day: 1, cents: 400 },
    last: { day: 4, cents: 500 },
    changeCents: 100,
    changePercent: 25,
  });
  assert.equal(summarizeHistory([{ day: 1, cents: null }]), null);
});

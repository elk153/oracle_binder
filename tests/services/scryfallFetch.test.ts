// D-090: the app-wide Scryfall queue, errors and retry rules
// (src/services/scryfallFetch.ts).
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import scryfallFetch, {
  createRequestQueue,
  retryDelay,
  ScryfallError,
  shouldRetryQuery,
} from "../../src/services/scryfallFetch.ts";

/** A clock that moves only on `advance`; a wait just records its length. */
function fakeClock() {
  let time = 1_000;
  const waits: number[] = [];
  return {
    waits,
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
    sleep: async (ms: number, signal?: AbortSignal) => {
      waits.push(ms);
      if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    },
  };
}

test("the queue spaces requests at least the gap apart, across callers", async () => {
  const clock = fakeClock();
  const waitForTurn = createRequestQueue(100, clock);
  // Three callers at the same moment, as parallel hooks would be: the first
  // starts at once, the others get the next free 100 ms slots.
  await Promise.all([waitForTurn(), waitForTurn(), waitForTurn()]);
  assert.deepEqual(clock.waits, [100, 200]);
});

test("the queue does not wait when the last request was long ago", async () => {
  const clock = fakeClock();
  const waitForTurn = createRequestQueue(100, clock);
  await waitForTurn();
  clock.advance(500);
  await waitForTurn();
  assert.deepEqual(clock.waits, []);
});

test("a cancelled request leaves the queue with an AbortError", async () => {
  const clock = fakeClock();
  const waitForTurn = createRequestQueue(100, clock);
  await waitForTurn();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(waitForTurn(controller.signal), { name: "AbortError" });
});

const noQueue = async () => {};
const respond = (body: string, init: ResponseInit = {}) => async () => new Response(body, init);

test("returns the JSON object and sends GET with Accept", async () => {
  let seen: RequestInit | undefined;
  const json = await scryfallFetch("https://api.scryfall.com/sets", {}, {
    queue: noQueue,
    fetchFn: async (_url, init) => {
      seen = init;
      return new Response(JSON.stringify({ object: "list", data: [] }));
    },
  });
  assert.deepEqual(json, { object: "list", data: [] });
  assert.equal(seen?.method, undefined);
  assert.deepEqual(seen?.headers, { Accept: "application/json" });
});

test("a body makes it a JSON POST", async () => {
  let seen: RequestInit | undefined;
  await scryfallFetch("https://api.scryfall.com/cards/collection", { body: { identifiers: [] } }, {
    queue: noQueue,
    fetchFn: async (_url, init) => {
      seen = init;
      return new Response(JSON.stringify({ object: "list", data: [] }));
    },
  });
  assert.equal(seen?.method, "POST");
  assert.equal(seen?.body, '{"identifiers":[]}');
});

test("a Scryfall error carries the status and Scryfall's details", async () => {
  const error = await scryfallFetch("https://api.scryfall.com/cards/x/1", {}, {
    queue: noQueue,
    fetchFn: respond(JSON.stringify({ object: "error", status: 404, details: "No card found." }), {
      status: 404,
    }),
  }).catch((caught: unknown) => caught);
  assert.ok(error instanceof ScryfallError);
  assert.equal(error.status, 404);
  assert.match(error.message, /No card found\./);
});

test("a 429 keeps its Retry-After, and a non-JSON error page still has its status", async () => {
  const limited = await scryfallFetch("https://api.scryfall.com/sets", {}, {
    queue: noQueue,
    fetchFn: respond("{}", { status: 429, headers: { "Retry-After": "2" } }),
  }).catch((caught: unknown) => caught);
  assert.ok(limited instanceof ScryfallError);
  assert.equal(limited.status, 429);
  assert.equal(limited.retryAfterMs, 2000);

  const gateway = await scryfallFetch("https://api.scryfall.com/sets", {}, {
    queue: noQueue,
    fetchFn: respond("<html>Bad gateway</html>", { status: 502, statusText: "Bad Gateway" }),
  }).catch((caught: unknown) => caught);
  assert.ok(gateway instanceof ScryfallError);
  assert.equal(gateway.status, 502);
});

test("no response is a ScryfallError without a status; a cancel stays an AbortError", async () => {
  const offline = await scryfallFetch("https://api.scryfall.com/sets", {}, {
    queue: noQueue,
    fetchFn: async () => {
      throw new TypeError("Failed to fetch");
    },
  }).catch((caught: unknown) => caught);
  assert.ok(offline instanceof ScryfallError);
  assert.equal(offline.status, null);

  const controller = new AbortController();
  const aborted = scryfallFetch("https://api.scryfall.com/sets", { signal: controller.signal }, {
    queue: noQueue,
    fetchFn: async () => {
      controller.abort();
      throw new DOMException("aborted", "AbortError");
    },
  });
  await assert.rejects(aborted, { name: "AbortError" });
});

test("retries only when trying again can help, at most 3 times", () => {
  const status = (code: number | null) => new ScryfallError("x", code);
  assert.equal(shouldRetryQuery(0, status(null)), true, "no response");
  assert.equal(shouldRetryQuery(0, status(429)), true, "too many requests");
  assert.equal(shouldRetryQuery(0, status(503)), true, "server error");
  assert.equal(shouldRetryQuery(0, status(404)), false, "unknown card");
  assert.equal(shouldRetryQuery(0, status(400)), false, "bad query");
  assert.equal(shouldRetryQuery(3, status(503)), false, "after 3 retries");
  assert.equal(shouldRetryQuery(0, new Error("Supabase")), true, "other errors keep the default");
  assert.equal(shouldRetryQuery(3, new Error("Supabase")), false);
});

test("waits 1 s, 2 s, 4 s, or Scryfall's Retry-After, at most 30 s", () => {
  assert.deepEqual([0, 1, 2].map((count) => retryDelay(count, new Error("x"))), [1000, 2000, 4000]);
  assert.equal(retryDelay(10, new Error("x")), 30_000);
  assert.equal(retryDelay(0, new ScryfallError("x", 429, 5000)), 5000);
  assert.equal(retryDelay(0, new ScryfallError("x", 429, 120_000)), 30_000);
});

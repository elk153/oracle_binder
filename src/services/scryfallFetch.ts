/*
 * D-090 step 1: the one way the app calls the Scryfall API.
 *
 * - One app-wide queue: requests start at least SCRYFALL_REQUEST_GAP_MS
 *   apart, wherever they come from (Search, Binder, the background prefetch),
 *   so parallel pages stay under Scryfall's limit of about 10 per second.
 *   A cancelled request leaves the queue.
 * - Shared handling: the Accept header, the HTTP status, reading the JSON and
 *   Scryfall's own error message. A failure is a ScryfallError with the HTTP
 *   status (null when Scryfall could not be reached).
 * - Retries are TanStack Query's (shouldRetryQuery and retryDelay below, set
 *   in queryProvider.ts), so there is one retry policy.
 *
 * Card images (cards.scryfall.io) are a CDN, not the API, and do not go
 * through here.
 */

export const SCRYFALL_REQUEST_GAP_MS = 100;

export type ScryfallJson = Record<string, unknown>;

export class ScryfallError extends Error {
  /** The HTTP status, or null when the request never got a response. */
  readonly status: number | null;
  /** From a 429's Retry-After header, in milliseconds. */
  readonly retryAfterMs: number | null;

  constructor(message: string, status: number | null, retryAfterMs: number | null = null) {
    super(message);
    this.name = "ScryfallError";
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

function abortError(): DOMException {
  return new DOMException("The Scryfall request was aborted.", "AbortError");
}

type Clock = {
  now: () => number;
  sleep: (ms: number, signal?: AbortSignal) => Promise<void>;
};

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(abortError());
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * A queue that hands out start times at least `gapMs` apart. Each caller
 * reserves the next free slot and waits for it; a cancelled wait rejects
 * with an AbortError (its slot simply passes unused).
 */
export function createRequestQueue(
  gapMs: number,
  clock: Clock = { now: () => Date.now(), sleep },
) {
  let nextStart = 0;
  return async function waitForTurn(signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) throw abortError();
    const now = clock.now();
    const start = Math.max(now, nextStart);
    nextStart = start + gapMs;
    if (start > now) await clock.sleep(start - now, signal);
  };
}

const waitForTurn = createRequestQueue(SCRYFALL_REQUEST_GAP_MS);

function isRecord(value: unknown): value is ScryfallJson {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function retryAfterMs(response: Response): number | null {
  const seconds = Number(response.headers.get("Retry-After"));
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null;
}

type ScryfallRequest = {
  signal?: AbortSignal;
  /** A JSON body makes it a POST (the /cards/collection endpoint). */
  body?: unknown;
};

type Options = {
  /** For tests: replaces `fetch` and the app-wide queue. */
  fetchFn?: (url: string, init: RequestInit) => Promise<Response>;
  queue?: (signal?: AbortSignal) => Promise<void>;
};

/** Fetches a Scryfall API URL and returns its JSON object. */
export default async function scryfallFetch(
  url: string,
  { signal, body }: ScryfallRequest = {},
  { fetchFn = (input, init) => fetch(input, init), queue = waitForTurn }: Options = {},
): Promise<ScryfallJson> {
  await queue(signal);

  let response: Response;
  try {
    response = await fetchFn(url, {
      signal,
      ...(body === undefined
        ? { headers: { Accept: "application/json" } }
        : {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ScryfallError("Could not reach Scryfall.", null);
  }

  let json: unknown = null;
  try {
    json = await response.json();
  } catch {
    // An error page that is not JSON: the status below says what happened.
  }

  if (!response.ok || (isRecord(json) && json.object === "error")) {
    const details =
      isRecord(json) && typeof json.details === "string"
        ? json.details
        : `${response.status} ${response.statusText}`.trim();
    throw new ScryfallError(`Scryfall API error: ${details}`, response.status, retryAfterMs(response));
  }

  if (!isRecord(json)) {
    throw new ScryfallError("Scryfall returned a response in an unexpected format.", response.status);
  }
  return json;
}

const MAX_RETRIES = 3;

/**
 * TanStack Query's `retry` (queryProvider.ts). A Scryfall request is retried
 * only when trying again can help: no response (network), 429 (too many
 * requests) or a 5xx. Any other 4xx (a 404 for an unknown card) is not.
 * Other errors (Supabase) keep TanStack's default of 3 retries.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  if (!(error instanceof ScryfallError)) return true;
  return error.status === null || error.status === 429 || error.status >= 500;
}

/** TanStack Query's `retryDelay`: 1 s, 2 s, 4 s…, or Scryfall's Retry-After. */
export function retryDelay(failureCount: number, error: unknown): number {
  if (error instanceof ScryfallError && error.retryAfterMs !== null) {
    return Math.min(error.retryAfterMs, 30_000);
  }
  return Math.min(1000 * 2 ** failureCount, 30_000);
}

// D-092: the request that sends a Supabase RPC while the page is closing.
// Kept apart from keepaliveRpc.ts (which needs the Supabase client and the
// session) so the request itself can be tested without a browser.

/**
 * Browsers allow at most 64 kB of `keepalive` request bodies in flight per
 * page. A little room is kept for anything else in flight; 500 ids (the
 * D-085 cap) take about 20 kB.
 */
export const KEEPALIVE_MAX_BODY_BYTES = 60_000;

export type KeepaliveRequest = { url: string; init: RequestInit };

/**
 * A `fetch` to PostgREST's RPC endpoint (`/rest/v1/rpc/<name>`) with the
 * user's access token, marked `keepalive` so the browser finishes it after
 * the page is gone. Null when the body is too large for `keepalive`.
 */
export function buildKeepaliveRpc(
  supabaseUrl: string,
  publishableKey: string,
  accessToken: string,
  functionName: string,
  args: object,
): KeepaliveRequest | null {
  const body = JSON.stringify(args);
  if (new TextEncoder().encode(body).length > KEEPALIVE_MAX_BODY_BYTES) return null;
  return {
    url: `${supabaseUrl.replace(/\/$/, "")}/rest/v1/rpc/${functionName}`,
    init: {
      method: "POST",
      keepalive: true,
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body,
    },
  };
}

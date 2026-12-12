// D-092: sends a Supabase RPC synchronously while the page is closing.
//
// supabase.rpc() cannot be used then: it reads the session asynchronously
// before its fetch, and by that time the page is gone and the browser has
// dropped the request. So the access token is kept here, in memory, up to
// date through onAuthStateChange, and the request is a plain `keepalive`
// fetch started inside the `pagehide` handler (undoWindow.ts).

import { supabase } from "./supabaseClient.ts";
import { buildKeepaliveRpc } from "./keepaliveRequest.ts";
import type { Database } from "../types/database.ts";

type Functions = Database["public"]["Functions"];

let session: { accessToken: string; expiresAt: number | null } | null = null;

function remember(next: { access_token: string; expires_at?: number } | null) {
  session = next
    ? { accessToken: next.access_token, expiresAt: next.expires_at ?? null }
    : null;
}

void supabase.auth.getSession().then(({ data }) => remember(data.session));
supabase.auth.onAuthStateChange((_event, next) => remember(next));

/**
 * Starts `functionName(args)` as a keepalive request at once. Returns false
 * when it cannot: signed out, an expired token (the server would refuse it),
 * or a body too large for keepalive. The caller then falls back to its
 * normal request.
 */
export function sendRpcOnClose<Name extends keyof Functions>(
  functionName: Name,
  args: Functions[Name]["Args"],
): boolean {
  if (!session) return false;
  if (session.expiresAt !== null && session.expiresAt * 1000 <= Date.now()) return false;
  const request = buildKeepaliveRpc(
    import.meta.env.VITE_SUPABASE_URL,
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    session.accessToken,
    functionName,
    args,
  );
  if (!request) return false;
  // Nobody reads the answer: the page is closing. A refused request means
  // the action did not happen, the safe side for the data.
  void fetch(request.url, request.init).catch(() => {});
  return true;
}

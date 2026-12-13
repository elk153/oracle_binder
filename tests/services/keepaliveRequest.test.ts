// D-092: the keepalive request that sends an undo-window action while the
// page closes (src/services/keepaliveRequest.ts).
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildKeepaliveRpc, KEEPALIVE_MAX_BODY_BYTES } from "../../src/services/keepaliveRequest.ts";

test("posts the arguments to the RPC endpoint with the user's token, as keepalive", () => {
  const request = buildKeepaliveRpc("https://example.supabase.co/", "pk", "token", "delete_binder_copies", {
    p_copy_ids: ["c1"],
  });
  assert.ok(request);
  assert.equal(request.url, "https://example.supabase.co/rest/v1/rpc/delete_binder_copies");
  assert.equal(request.init.method, "POST");
  assert.equal(request.init.keepalive, true);
  assert.deepEqual(request.init.headers, {
    apikey: "pk",
    Authorization: "Bearer token",
    "Content-Type": "application/json",
  });
  assert.equal(request.init.body, '{"p_copy_ids":["c1"]}');
});

test("500 ids (the D-085 cap) fit; a body over the keepalive limit is refused", () => {
  const ids = Array.from({ length: 500 }, () => crypto.randomUUID());
  const fits = buildKeepaliveRpc("https://x.supabase.co", "pk", "t", "delete_deck_entries", { p_entry_ids: ids });
  assert.ok(fits);
  assert.ok(String(fits.init.body).length < KEEPALIVE_MAX_BODY_BYTES / 2);

  const tooLarge = buildKeepaliveRpc("https://x.supabase.co", "pk", "t", "delete_deck_entries", {
    p_entry_ids: Array.from({ length: 2000 }, () => crypto.randomUUID()),
  });
  assert.equal(tooLarge, null);
});

// D-093: each useRealtimeInvalidation instance subscribes on its own channel
// name, so supabase-js never hands back a channel that is joined or closing.
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import { realtimeChannelName } from "../../src/hooks/realtimeChannelName.ts";

test("names hold the table, the user and the instance id", () => {
  assert.equal(
    realtimeChannelName("binders", "user-1", "abc"),
    "invalidate-binders-user-1-abc",
  );
});

test("two instances for the same table and user get different names", () => {
  const first = realtimeChannelName("favorites", "user-1");
  const second = realtimeChannelName("favorites", "user-1");
  assert.notEqual(first, second);
  assert.match(first, /^invalidate-favorites-user-1-[0-9a-f-]{36}$/);
});

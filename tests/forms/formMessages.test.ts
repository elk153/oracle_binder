// D-096: which validation message a field of the shared form kit shows
// (src/features/forms/formMessages.ts).
//
// Run from the repository root (Node 22, no dependency):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
import { test } from "node:test";
import assert from "node:assert/strict";
import { currentMessage, isFormMessage } from "../../src/features/forms/formMessages.ts";

test("only form messages count; other error values are ignored", () => {
  assert.equal(isFormMessage({ key: "priceInvalid" }), true);
  assert.equal(isFormMessage("priceInvalid"), false);
  assert.equal(isFormMessage(undefined), false);
  assert.equal(currentMessage([undefined, "text", { key: "priceInvalid" }], "-1")?.key, "priceInvalid");
});

test("a message without forValue always applies", () => {
  assert.deepEqual(currentMessage([{ key: "deckNeedsOwned" }], "deck:1"), { key: "deckNeedsOwned" });
});

test("a message with forValue applies only while the field holds that value", () => {
  const unknown = { key: "unknownSet", set: "Nowhere", forValue: "Nowhere " } as const;
  assert.equal(currentMessage([unknown], "Nowhere ")?.key, "unknownSet");
  assert.equal(currentMessage([unknown], "Nowhere L"), undefined);
});

test("no errors, no message", () => {
  assert.equal(currentMessage([], ""), undefined);
});

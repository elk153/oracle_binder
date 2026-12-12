// D-071: optimistic Binder/Deck updates (src/features/optimisticCache.ts).
//
// Run from the repository root (Node 22):
//
//   node --experimental-strip-types --test "tests/**/*.test.ts"
//
// The helpers are tested on their own, and through a real TanStack Query
// mutation (MutationObserver from @tanstack/query-core, already installed with
// @tanstack/react-query): the list must change before the request finishes,
// and go back when the request fails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MutationObserver, QueryClient } from "@tanstack/query-core";
import {
  applyChanges,
  patchLists,
  releaseDeckEntriesOf,
  restoreRows,
  rollbackPatches,
  changedRowIds,
  temporaryId,
  toOptimisticCopy,
  toOptimisticDeckEntry,
  updateById,
  type DeckEntry,
  type ListSnapshot,
} from "../../src/features/optimisticCache.ts";

type Row = { id: string; name: string; binder_id: string | null };

const copiesKey = ["binderCopies", "user-1"];
const deckKey = ["deckCards", "user-1"];

function entry(id: string, kind: string, copyId: string | null): DeckEntry {
  return toOptimisticDeckEntry(
    { id, deck_id: "deck-1", kind, binder_card_id: copyId, scryfall_id: "card-1" },
    "user-1",
  );
}

test("applyChanges skips undefined values and keeps null", () => {
  const row: Row = { id: "a", name: "old", binder_id: "b1" };
  assert.deepEqual(applyChanges(row, { name: undefined, binder_id: null }), {
    id: "a",
    name: "old",
    binder_id: null,
  });
});

test("updateById changes only the listed rows", () => {
  const rows: Row[] = [
    { id: "a", name: "A", binder_id: null },
    { id: "b", name: "B", binder_id: null },
  ];
  const next = updateById<Row>(["b"], (row) => ({ ...row, name: "changed" }))(rows);
  assert.equal(next[0], rows[0]);
  assert.equal(next[1].name, "changed");
});

test("releaseDeckEntriesOf turns the copy's Binder entry into a virtual card", () => {
  const entries = [entry("e1", "binder", "c1"), entry("e2", "binder", "c2"), entry("e3", "proxy", null)];
  const next = releaseDeckEntriesOf(["c1"])(entries);
  assert.equal(next[0].kind, "virtual");
  assert.equal(next[0].binder_card_id, null);
  assert.equal(next[1], entries[1]);
  assert.equal(next[2], entries[2]);
});

test("releaseDeckEntriesOf releases several copies at once (D-079 bulk)", () => {
  const entries = [
    entry("e1", "binder", "c1"),
    entry("e2", "binder", "c2"),
    entry("e3", "binder", "c3"),
    entry("e4", "virtual", null),
  ];
  const next = releaseDeckEntriesOf(["c1", "c3"])(entries);
  assert.deepEqual(
    next.map((row) => [row.kind, row.binder_card_id]),
    [
      ["virtual", null],
      ["binder", "c2"],
      ["virtual", null],
      ["virtual", null],
    ],
  );
  assert.equal(next[1], entries[1]);
  assert.equal(next[3], entries[3]);
});

test("restoreRows: two overlapping actions undone oldest first both come back (D-080)", async () => {
  const queryClient = new QueryClient();
  const copies = [
    { id: "a", name: "A", binder_id: null },
    { id: "b", name: "B", binder_id: null },
    { id: "c", name: "C", binder_id: null },
  ];
  queryClient.setQueryData(copiesKey, copies);
  const without = (id: string) => (list: Row[]) => list.filter((row) => row.id !== id);

  // Action 1 deletes A, then action 2 deletes C, both still in their window.
  const first = await patchLists(queryClient, [[copiesKey, without("a")]]);
  const second = await patchLists(queryClient, [[copiesKey, without("c")]]);
  assert.deepEqual(queryClient.getQueryData<Row[]>(copiesKey)?.map((row) => row.id), ["b"]);

  restoreRows(queryClient, first, ["a"]);
  assert.deepEqual(
    queryClient.getQueryData<Row[]>(copiesKey)?.map((row) => row.id),
    ["a", "b"],
    "undoing the first brings A back and keeps C deleted",
  );
  restoreRows(queryClient, second, ["c"]);
  assert.deepEqual(
    queryClient.getQueryData<Row[]>(copiesKey)?.map((row) => row.id),
    ["a", "b", "c"],
    "undoing the second brings C back without losing A",
  );
});

test("restoreRows also puts back deck entries that used a touched copy", async () => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(deckKey, [entry("e1", "binder", "c1"), entry("e2", "proxy", null)]);
  const snapshots = await patchLists(queryClient, [[deckKey, releaseDeckEntriesOf(["c1"])]]);
  assert.equal(queryClient.getQueryData<DeckEntry[]>(deckKey)?.[0].kind, "virtual");
  restoreRows(queryClient, snapshots, ["c1"]);
  const after = queryClient.getQueryData<DeckEntry[]>(deckKey);
  assert.deepEqual(after?.map((row) => [row.id, row.kind, row.binder_card_id]), [
    ["e1", "binder", "c1"],
    ["e2", "proxy", null],
  ]);
});

test("toOptimisticCopy fills database defaults and keeps the given id", () => {
  const copy = toOptimisticCopy(
    { id: "c1", scryfall_id: "card-1", rarity: "rare", status: "owned", finish: "foil" },
    "user-1",
  );
  assert.equal(copy.id, "c1");
  assert.equal(copy.user_id, "user-1");
  assert.equal(copy.finish, "foil");
  assert.equal(copy.binder_id, null);
  assert.equal(copy.notes, null);
  assert.ok(!Number.isNaN(Date.parse(copy.created_at)));
});

test("temporary deck entry ids cannot collide with database ids", () => {
  const id = toOptimisticDeckEntry(
    { deck_id: "d", kind: "binder", binder_card_id: "c", scryfall_id: "s" },
    "u",
  ).id;
  assert.match(id, /^optimistic-/);
  assert.notEqual(temporaryId(), temporaryId());
});

test("patchLists patches loaded lists, skips missing ones, rollbackPatches undoes", async () => {
  const client = new QueryClient();
  const rows: Row[] = [{ id: "a", name: "A", binder_id: "b1" }];
  client.setQueryData(copiesKey, rows);

  const snapshots = await patchLists(client, [
    [copiesKey, updateById<Row>(["a"], (row) => ({ ...row, binder_id: null }))],
    [deckKey, () => [entry("never", "binder", "a")]],
  ]);

  assert.equal(client.getQueryData<Row[]>(copiesKey)?.[0].binder_id, null);
  assert.equal(client.getQueryData(deckKey), undefined, "a list that is not loaded stays unloaded");

  rollbackPatches(client, snapshots);
  assert.deepEqual(client.getQueryData(copiesKey), rows);
});

// A mutation shaped like the ones in useBinderCopies.ts / useDeckManagement.ts.
function removeCopyMutation(client: QueryClient, request: () => Promise<void>) {
  return new MutationObserver<void, Error, string, ListSnapshot[]>(client, {
    mutationFn: request,
    onMutate: (copyId) =>
      patchLists(client, [
        [copiesKey, (current: Row[]) => current.filter((row) => row.id !== copyId)],
        [deckKey, releaseDeckEntriesOf([copyId])],
      ]),
    onError: (_error, _copyId, snapshots) => rollbackPatches(client, snapshots),
  });
}

function loadLists(client: QueryClient) {
  client.setQueryData<Row[]>(copiesKey, [
    { id: "c1", name: "Copy 1", binder_id: null },
    { id: "c2", name: "Copy 2", binder_id: null },
  ]);
  client.setQueryData<DeckEntry[]>(deckKey, [entry("e1", "binder", "c1")]);
}

test("a mutation changes both lists before the request finishes", async () => {
  const client = new QueryClient();
  loadLists(client);
  let finishRequest = () => {};
  const request = () => new Promise<void>((resolve) => { finishRequest = resolve; });

  const running = removeCopyMutation(client, request).mutate("c1");
  await new Promise((resolve) => setTimeout(resolve, 0)); // let onMutate run

  assert.deepEqual(client.getQueryData<Row[]>(copiesKey)?.map((row) => row.id), ["c2"]);
  assert.equal(client.getQueryData<DeckEntry[]>(deckKey)?.[0].kind, "virtual");

  finishRequest();
  await running;
  assert.deepEqual(client.getQueryData<Row[]>(copiesKey)?.map((row) => row.id), ["c2"]);
});

test("a failed mutation puts both lists back", async () => {
  const client = new QueryClient();
  loadLists(client);
  const before = {
    copies: client.getQueryData(copiesKey),
    deck: client.getQueryData(deckKey),
  };

  await assert.rejects(
    removeCopyMutation(client, () => Promise.reject(new Error("refused"))).mutate("c1"),
    /refused/,
  );

  // Same content (TanStack Query may rebuild the array: structural sharing).
  assert.deepEqual(client.getQueryData(copiesKey), before.copies);
  assert.deepEqual(client.getQueryData(deckKey), before.deck);
});

// D-091: a failed single action undoes only its own rows.

test("changedRowIds lists added, removed and replaced rows only", () => {
  const a = { id: "a" };
  const b = { id: "b" };
  const c = { id: "c" };
  assert.deepEqual(changedRowIds([a, b, c], [a, { id: "b" }, { id: "d" }]).sort(), ["b", "c", "d"]);
  assert.deepEqual(changedRowIds([a, b], [a, b]), []);
  assert.equal(changedRowIds([{ name: "no id" }], []), undefined);
});

/** A single action shaped like updateCopy / moveCopies, with its own request. */
function renameMutation(client: QueryClient, request: () => Promise<void>) {
  return new MutationObserver<void, Error, { id: string; name: string }, ListSnapshot[]>(client, {
    mutationFn: request,
    onMutate: ({ id, name }) =>
      patchLists(client, [[copiesKey, updateById<Row>([id], (row) => ({ ...row, name }))]]),
    onError: (_error, _input, snapshots) => rollbackPatches(client, snapshots),
  });
}

test("A fails after B succeeded: A is undone, B's change stays (review issue 1)", async () => {
  const client = new QueryClient();
  loadLists(client);
  let failA: (error: Error) => void = () => {};
  const actionA = renameMutation(client, () => new Promise<void>((_resolve, reject) => { failA = reject; }));
  const runningA = actionA.mutate({ id: "c1", name: "A's name" });
  await new Promise((resolve) => setTimeout(resolve, 0));

  await renameMutation(client, () => Promise.resolve()).mutate({ id: "c2", name: "B's name" });
  failA(new Error("refused"));
  await assert.rejects(runningA, /refused/);

  const names = client.getQueryData<Row[]>(copiesKey)?.map((row) => row.name);
  assert.deepEqual(names, ["Copy 1", "B's name"], "A's row is back, B's change is kept");
});

test("a failed add removes its temporary row and nothing else", async () => {
  const client = new QueryClient();
  loadLists(client);
  const optimistic: Row = { id: temporaryId(), name: "new", binder_id: null };
  const add = new MutationObserver<void, Error, void, ListSnapshot[]>(client, {
    mutationFn: () => Promise.reject(new Error("refused")),
    onMutate: () => patchLists(client, [[copiesKey, (current: Row[]) => [...current, optimistic]]]),
    onError: (_error, _input, snapshots) => rollbackPatches(client, snapshots),
  });
  await assert.rejects(add.mutate(), /refused/);
  assert.deepEqual(client.getQueryData<Row[]>(copiesKey)?.map((row) => row.id), ["c1", "c2"]);
});

test("a removed row comes back in its old place", async () => {
  const client = new QueryClient();
  client.setQueryData<Row[]>(copiesKey, [
    { id: "a", name: "A", binder_id: null },
    { id: "b", name: "B", binder_id: null },
    { id: "c", name: "C", binder_id: null },
  ]);
  const snapshots = await patchLists(client, [
    [copiesKey, (current: Row[]) => current.filter((row) => row.id !== "b")],
  ]);
  rollbackPatches(client, snapshots);
  assert.deepEqual(client.getQueryData<Row[]>(copiesKey)?.map((row) => row.id), ["a", "b", "c"]);
});

test("after a failure the patched lists are refetched, unless another action is pending", async () => {
  const client = new QueryClient();
  loadLists(client);
  await assert.rejects(
    renameMutation(client, () => Promise.reject(new Error("refused"))).mutate({ id: "c1", name: "x" }),
    /refused/,
  );
  assert.equal(client.getQueryState(copiesKey)?.isInvalidated, true, "alone: refetched");

  const other = new QueryClient();
  loadLists(other);
  let finishOther = () => {};
  const pending = renameMutation(other, () => new Promise<void>((resolve) => { finishOther = resolve; }))
    .mutate({ id: "c2", name: "pending" });
  await new Promise((resolve) => setTimeout(resolve, 0));
  await assert.rejects(
    renameMutation(other, () => Promise.reject(new Error("refused"))).mutate({ id: "c1", name: "x" }),
    /refused/,
  );
  assert.equal(other.getQueryState(copiesKey)?.isInvalidated, false, "another pending: not refetched");
  assert.equal(other.getQueryData<Row[]>(copiesKey)?.[1].name, "pending", "its change stays on screen");
  finishOther();
  await pending;
});

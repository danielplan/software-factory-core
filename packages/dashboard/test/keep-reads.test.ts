import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { z } from "zod";

import {
  keptReadOf,
  readAgain,
  readFrom,
  STATE_KEY,
} from "../src/api/query.ts";
import { changedLabel } from "../src/api/read-labels.ts";

// The Factory page reads its board at an address that changes with each read
// of the factory's (`?read=N`): the last board stays while the next comes in,
// a failed read leaves it with a quiet note, and what did not change keeps
// its identity (what `memo` on a card or column relies on, so it does not
// draw again).

const schema = z.object({
  columns: z.array(
    z.object({
      id: z.string(),
      cards: z.array(z.object({ number: z.number(), title: z.string() })),
    }),
  ),
});
type Board = z.infer<typeof schema>;

const board = (title: string): Board => ({
  columns: [
    { id: "todo", cards: [{ number: 1, title: "One" }] },
    { id: "review", cards: [{ number: 2, title }] },
  ],
});

// What the server answers at each address; a promise waits until `release`.
const original = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = original;
});

function serving(answers: Record<string, Board | "fails" | Promise<Board>>) {
  globalThis.fetch = async (input: unknown) => {
    const answer = await answers[String(input).split("&")[0] ?? ""];
    if (answer === "fails" || answer === undefined)
      return new Response(JSON.stringify({ error: "GitHub is away" }), {
        status: 502,
      });
    return new Response(JSON.stringify(answer));
  };
}

const at = (read: number) => `/api/kobble/factory?read=${String(read)}`;

async function observing(client: QueryClient, read: number) {
  const observer = new QueryObserver(
    client,
    keptReadOf(at(read), schema, client),
  );
  await observer.refetch();
  return observer;
}

test("the last board stays while the next read comes in", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const gate: { open?: (board: Board) => void } = {};
  const next = new Promise<Board>((resolve) => {
    gate.open = resolve;
  });
  serving({ [at(1)]: board("Old"), [at(2)]: next });
  const observer = await observing(client, 1);
  assert.equal(
    observer.getCurrentResult().data?.columns[1]?.cards[0]?.title,
    "Old",
  );

  observer.setOptions(keptReadOf(at(2), schema, client));
  const waiting = observer.getCurrentResult();
  assert.equal(waiting.isPlaceholderData, true);
  assert.equal(waiting.data.columns[1]?.cards[0]?.title, "Old");
  assert.deepEqual(readFrom(waiting, at(2), true, client), {
    data: waiting.data,
    problem: null,
    missing: false,
    stale: false,
  });

  gate.open?.(board("New"));
  await observer.refetch();
  assert.equal(
    observer.getCurrentResult().data?.columns[1]?.cards[0]?.title,
    "New",
  );
  assert.equal(observer.getCurrentResult().isPlaceholderData, false);
});

test("a read that fails leaves the last board and says so, until the next good read", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  serving({ [at(1)]: board("Old"), [at(2)]: "fails", [at(3)]: board("Newer") });
  const observer = await observing(client, 1);

  observer.setOptions(keptReadOf(at(2), schema, client));
  await observer.refetch();
  const failed = readFrom(observer.getCurrentResult(), at(2), true, client);
  assert.equal(failed.data?.columns[1]?.cards[0]?.title, "Old");
  assert.equal(failed.problem, null);
  assert.equal(failed.stale, true);

  observer.setOptions(keptReadOf(at(3), schema, client));
  await observer.refetch();
  const good = readFrom(observer.getCurrentResult(), at(3), true, client);
  assert.equal(good.data?.columns[1]?.cards[0]?.title, "Newer");
  assert.equal(good.stale, false);
});

test("a board opened again after a failed read still shows the last good one", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  serving({ [at(1)]: board("Old"), [at(2)]: "fails" });
  await observing(client, 1);
  const again = await observing(client, 2);
  const shown = readFrom(again.getCurrentResult(), at(2), true, client);
  assert.equal(shown.data?.columns[1]?.cards[0]?.title, "Old");
  assert.equal(shown.stale, true);
});

test("with nothing read before, a failed read is a problem and no board", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  serving({ [at(1)]: "fails" });
  const observer = await observing(client, 1);
  const shown = readFrom(observer.getCurrentResult(), at(1), true, client);
  assert.equal(shown.data, null);
  assert.equal(shown.problem, "GitHub is away");
  assert.equal(shown.stale, false);
});

test("a read without keep shows the problem and never the last answer beside it", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  serving({ [at(1)]: board("Old"), [at(2)]: "fails" });
  await observing(client, 1);
  const again = await observing(client, 2);
  const shown = readFrom(again.getCurrentResult(), at(2), false, client);
  assert.equal(shown.data, null);
  assert.equal(shown.problem, "GitHub is away");
});

test("what did not change in a new board keeps its identity", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  serving({ [at(1)]: board("Old"), [at(2)]: board("New") });
  const observer = await observing(client, 1);
  const before = observer.getCurrentResult().data;

  observer.setOptions(keptReadOf(at(2), schema, client));
  await observer.refetch();
  const after = observer.getCurrentResult().data;
  assert.notEqual(after, before);
  assert.equal(after?.columns[0], before?.columns[0]);
  assert.equal(after?.columns[0]?.cards[0], before?.columns[0]?.cards[0]);
  assert.notEqual(after?.columns[1], before?.columns[1]);
});

test("an event with a label reads again only the answers it names", () => {
  const client = new QueryClient();
  const keys = [
    STATE_KEY,
    ["/api/kobble/signals"],
    ["/api/kobble/handled"],
    ["/api/kobble/exploration?id=X-1"],
    ["/api/kobble/explorations"],
    [at(4)],
    ["/api/updates"],
    ["/api/setup/team"],
  ];
  const stale = () =>
    keys
      .filter((key) => client.getQueryState(key)?.isInvalidated)
      .map((key) => key[0]);
  const reset = () => {
    for (const key of keys) client.setQueryData(key, {});
  };

  reset();
  void readAgain("signals", client);
  assert.deepEqual(stale(), ["/api/kobble/signals", "/api/kobble/handled"]);

  reset();
  void readAgain("explorations", client);
  assert.deepEqual(stale(), [
    "/api/kobble/exploration?id=X-1",
    "/api/kobble/explorations",
  ]);

  reset();
  void readAgain("work", client);
  assert.deepEqual(stale(), [at(4)]);
});

test("an event with no label, or one nobody knows, reads every answer again but the state's", () => {
  const client = new QueryClient();
  const keys = [STATE_KEY, ["/api/kobble/signals"], [at(4)], ["/api/updates"]];
  for (const label of [undefined, "", "something-new"]) {
    for (const key of keys) client.setQueryData(key, {});
    void readAgain(label, client);
    assert.deepEqual(
      keys
        .filter((key) => client.getQueryState(key)?.isInvalidated)
        .map((key) => key[0]),
      ["/api/kobble/signals", at(4), "/api/updates"],
    );
  }
});

test("the label of an event is what its data says, if it says one", () => {
  assert.equal(changedLabel('{"what":"signals"}'), "signals");
  assert.equal(changedLabel('{"what":""}'), undefined);
  assert.equal(changedLabel("{}"), undefined);
  assert.equal(changedLabel("not json"), undefined);
});

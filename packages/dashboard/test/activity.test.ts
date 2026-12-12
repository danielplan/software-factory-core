import assert from "node:assert/strict";
import { test } from "node:test";

import { QueryClient, QueryObserver, skipToken } from "@tanstack/react-query";

import {
  activityKey,
  seedActivity,
  takeActivity,
} from "../src/api/activity.ts";
import type { State } from "../src/api/schemas/state.ts";

// A running card's line is kept apart from the factory's state: an
// `activity` event reaches what shows that card's steps, and nothing that
// shows the state (the board, the settings, the other pages) is told.

const STATE_KEY = ["/api/state"];

// What the board reads: told of every change to the state's query, as each
// component that reads the state is (a render each).
function watching(client: QueryClient) {
  const told: unknown[] = [];
  const state = { mode: "factory", work: null };
  client.setQueryData(STATE_KEY, state);
  const observer = new QueryObserver(client, {
    queryKey: STATE_KEY,
    queryFn: skipToken,
  });
  const stop = observer.subscribe((result) => told.push(result.data));
  told.length = 0;
  return { told, stop };
}

const line = (number: number, steps: string[]) =>
  JSON.stringify({ number, activity: steps.at(-1) ?? null, steps });

test("an activity event updates the card's line and does not tell the state's readers", () => {
  const client = new QueryClient();
  const board = watching(client);
  const card = new QueryObserver(client, {
    queryKey: activityKey(2),
    queryFn: skipToken,
  });
  const seen: unknown[] = [];
  const stop = card.subscribe((result) => seen.push(result.data));

  takeActivity(client, line(2, ["Reading"]));
  takeActivity(client, line(2, ["Reading", "Editing a file"]));
  takeActivity(client, line(3, ["Reading"]));

  assert.deepEqual(client.getQueryData(activityKey(2)), {
    number: 2,
    activity: "Editing a file",
    steps: ["Reading", "Editing a file"],
  });
  assert.equal(seen.length, 2);
  // The board was told nothing: no card of it draws again.
  assert.deepEqual(board.told, []);
  stop();
  board.stop();
});

test("a line that cannot be read is left", () => {
  const client = new QueryClient();
  takeActivity(client, line(2, ["Reading"]));
  takeActivity(client, "not json");
  takeActivity(client, JSON.stringify({ number: "two" }));
  assert.deepEqual(client.getQueryData(activityKey(2)), {
    number: 2,
    activity: "Reading",
    steps: ["Reading"],
  });
});

const building = (cards: { number: number; steps: string[] }[]) =>
  ({
    mode: "factory",
    work: {
      builder: {
        working: cards[0] && {
          ...cards[0],
          activity: cards[0].steps.at(-1) ?? null,
        },
        also: cards.slice(1).map((one) => ({
          ...one,
          activity: one.steps.at(-1) ?? null,
        })),
      },
    },
  }) as unknown as State;

test("the state's own lines are the start, and a card no longer built has none", () => {
  const client = new QueryClient();
  // An older line from a build that ended.
  takeActivity(client, line(7, ["Finished"]));
  seedActivity(
    client,
    building([
      { number: 2, steps: ["Reading"] },
      { number: 3, steps: ["Reading", "Running the tests"] },
    ]),
  );
  assert.deepEqual(client.getQueryData(activityKey(2)), {
    number: 2,
    activity: "Reading",
    steps: ["Reading"],
  });
  assert.equal(
    (client.getQueryData(activityKey(3)) as { activity: string }).activity,
    "Running the tests",
  );
  assert.equal(client.getQueryData(activityKey(7)), null);
  // A setup, which has no board at all.
  seedActivity(client, { mode: "setup" } as unknown as State);
  assert.equal(client.getQueryData(activityKey(2)), null);
});

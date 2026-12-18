import assert from "node:assert/strict";
import { test } from "node:test";

import type { SortGroup } from "../src/api/schemas/signals.ts";
import {
  isTrying,
  tryOutButton,
  tryOutHint,
  tryOutPictureSrc,
} from "../src/extensions/signals/try-out-words.ts";

// What a signal shows of Sieve's try-out: its button, the hint on its row
// and where its pictures come from.

const thing = (type: string, tryOut: object | null = null): SortGroup =>
  ({ id: "G-1", type, tryOut }) as unknown as SortGroup;

const withState = (state: string) => ({ state, at: "2026-12-16T10:00:00Z" });

test("a bug that was not tried has Try it out, a wish or feedback has no button", () => {
  assert.deepEqual(tryOutButton(thing("bug")), {
    words: "tryIt",
    route: "tryout",
  });
  assert.equal(tryOutButton(thing("wish")), null);
  assert.equal(tryOutButton(thing("feedback")), null);
});

test("a bug with a result of any of the three kinds has Try again", () => {
  for (const state of ["seen", "not-seen", "could-not"])
    assert.deepEqual(tryOutButton(thing("bug", withState(state))), {
      words: "tryAgain",
      route: "tryout",
    });
});

test("a bug that waits or is being tried has Stop, which stops it", () => {
  for (const state of ["waiting", "running"])
    assert.deepEqual(tryOutButton(thing("bug", withState(state))), {
      words: "stop",
      route: "tryout/stop",
    });
});

test("only waiting and running are not over", () => {
  assert.equal(isTrying(null), false);
  assert.equal(isTrying(withState("waiting") as never), true);
  assert.equal(isTrying(withState("running") as never), true);
  assert.equal(isTrying(withState("seen") as never), false);
});

test("every state has its own hint, and Could not try is never Not seen", () => {
  const hints = ["waiting", "running", "seen", "not-seen", "could-not"].map(
    (state) => tryOutHint(withState(state) as never),
  );
  assert.deepEqual(hints, [
    "waiting",
    "running",
    "seen",
    "notSeen",
    "couldNot",
  ]);
  assert.equal(new Set(hints).size, 5);
  assert.equal(tryOutHint(null), null);
});

test("a picture is asked from the shot route, its names made safe", () => {
  assert.equal(
    tryOutPictureSrc("G-3", "after.png"),
    "/api/kobble/signals/tryout/shot?group=G-3&name=after.png",
  );
  assert.equal(
    tryOutPictureSrc("G-3", "a b&c.png"),
    "/api/kobble/signals/tryout/shot?group=G-3&name=a%20b%26c.png",
  );
});

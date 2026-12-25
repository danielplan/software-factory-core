import assert from "node:assert/strict";
import { test } from "node:test";

import { tryAgain } from "../src/extensions/factory/builder/retries.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";

const NOW = new Date("2026-03-01T10:00:00Z");

test("the same thing is tried twice more, then a person is asked", () => {
  const thread: { body: string }[] = [];
  const waits: number[] = [];
  for (;;) {
    const pause = tryAgain(thread, "spawn claude ENOENT\n    at x", NOW);
    if (!pause) break;
    assert.equal(pause.reason, "try-again");
    assert.equal(pause.onlyThisCard, true);
    waits.push((pause.until.getTime() - NOW.getTime()) / 60_000);
    // What the factory says on the way there does not end the count.
    thread.push(
      { body: pause.comment() },
      { body: markComment("Started.", "started") },
    );
  }
  assert.deepEqual(waits, [1, 5]);
});

test("something else, or a person's word, starts the count again", () => {
  const first = tryAgain([], "the disk said no", NOW);
  assert.ok(first);
  const twice = [{ body: first.comment() }, { body: first.comment() }];
  assert.equal(tryAgain(twice, "the disk said no", NOW), null);
  assert.ok(tryAgain(twice, "the code host said no", NOW));
  assert.ok(
    tryAgain([...twice, { body: "Try once more" }], "the disk said no", NOW),
  );
});

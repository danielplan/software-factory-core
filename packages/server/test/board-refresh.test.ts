import assert from "node:assert/strict";
import { test } from "node:test";

import { BoardWork } from "../src/extensions/factory/builder/board-work.ts";

// Whoever asks for the board while it is being read sees it as it is after
// they asked, not the older reading under way.

test("a reading asked for during a reading ends only once the board was read again", async () => {
  const answers: (() => void)[] = [];
  const work = new BoardWork({
    cards: {
      list: () =>
        new Promise((done) => {
          answers.push(() => {
            done([]);
          });
        }),
    },
    pullRequests: {},
    jobs: {},
    onChange: () => undefined,
  } as unknown as ConstructorParameters<typeof BoardWork>[0]);
  const nextTick = () => new Promise((done) => setImmediate(done));

  void work.refresh();
  let done = false;
  const asked = work.refresh().then(() => (done = true));
  answers[0]?.();
  await nextTick();
  assert.equal(done, false);
  assert.equal(answers.length, 2);
  answers[1]?.();
  await asked;
});

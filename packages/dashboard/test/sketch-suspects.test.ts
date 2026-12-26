import assert from "node:assert/strict";
import { test } from "node:test";

import { SketchSuspects } from "../src/extensions/explorations/board/sketch-suspects.ts";

// Every card's frame runs in the same process of the browser, so one that
// never ends silences them all: each is then run alone, and only the one at
// fault is stopped.

function clock() {
  const waiting: (() => void)[] = [];
  return {
    later: (run: () => void) => {
      waiting.push(run);
    },
    run() {
      for (let step = 0; step < 100 && waiting.length > 0; step += 1)
        waiting.shift()?.();
    },
  };
}

function card(suspects: SketchSuspects, name: string, loops = () => false) {
  const state = { held: false, stopped: false, focused: false };
  const leave = suspects.join({
    hold: (held) => {
      state.held = held;
    },
    // Silent while it is run when its script never ends.
    alive: () => !state.held && !loops(),
    focused: () => state.focused,
    stop: () => {
      state.stopped = true;
      leave();
    },
  });
  return {
    name,
    state,
    silent() {
      suspects.silent();
    },
  };
}

test("a card alone on the board is stopped at once", () => {
  const time = clock();
  const suspects = new SketchSuspects(time.later);
  const loop = card(suspects, "loop", () => true);
  loop.silent();
  assert.equal(loop.state.stopped, true);
});

test("only the card at fault is stopped, the others run again", () => {
  const time = clock();
  const suspects = new SketchSuspects(time.later);
  const good = card(suspects, "good");
  const loop = card(suspects, "loop", () => true);
  const also = card(suspects, "also");
  good.silent();
  also.silent();
  time.run();
  assert.equal(loop.state.stopped, true);
  for (const one of [good, also]) {
    assert.equal(one.state.stopped, false, one.name);
    assert.equal(one.state.held, false, one.name);
  }
});

test("a loop that only starts when tapped is the card that was tapped", () => {
  const time = clock();
  const suspects = new SketchSuspects(time.later);
  const good = card(suspects, "good");
  const tapped = card(suspects, "tapped");
  tapped.state.focused = true;
  good.silent();
  time.run();
  assert.equal(tapped.state.stopped, true);
  assert.equal(good.state.stopped, false);
  assert.equal(good.state.held, false);
});

test("silence that no card explains stops none", () => {
  const time = clock();
  const suspects = new SketchSuspects(time.later);
  const one = card(suspects, "one");
  const two = card(suspects, "two");
  one.silent();
  time.run();
  assert.equal(one.state.stopped, false);
  assert.equal(two.state.stopped, false);
  assert.equal(one.state.held, false);
});

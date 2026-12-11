import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude, ClaudeResult, RunOptions } from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";
import { stepsInto } from "../src/extensions/explorations/making.ts";
import { viewOf } from "../src/extensions/explorations/talk-view.ts";
import type { PrototypeMode } from "../src/prototypes/mode.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The explorer's steps follow what Claude Code reports, never the clock; a
// turn that failed says why in plain words and can be tried again.

const RIGHTS = { readOnly: true };

// A Claude Code that reports what the test says, then ends when it says.
function reporting() {
  let options: RunOptions | null = null;
  let ending: ((result: ClaudeResult) => void) | null = null;
  const claude: Claude = {
    run(given) {
      options = given;
      return new Promise((resolve) => {
        ending = resolve;
      });
    },
  };
  return {
    claude,
    report: (line: string) => options?.onActivity(line),
    write: (text: string) => options?.onText?.(text),
    end: (result: ClaudeResult) => ending?.(result),
  };
}

test("a step is reached when the explorer reports it, not before, and never goes back", async () => {
  const held = reporting();
  const talk = new Talk({ claude: held.claude, cwd: "/p", onChange: () => {} });
  const turn = talk.answer("Hello", undefined, RIGHTS);
  assert.equal(talk.step, 0);
  held.report("Getting started");
  held.report("Using look at board (setup)");
  assert.equal(talk.step, 0);
  held.report("Reading src/pay.ts");
  assert.equal(talk.step, 1);
  held.report("Searching for “card”");
  assert.equal(talk.step, 1);
  held.report("Using add choice (setup)");
  assert.equal(talk.step, 2);
  held.report("Reading src/pay.ts");
  assert.equal(talk.step, 2);
  held.end({ ok: true, text: "Done." });
  await turn;
  // The next turn starts over.
  const again = talk.answer("More", undefined, RIGHTS);
  assert.equal(talk.step, 0);
  held.end({ ok: true, text: "Ok." });
  await again;
});

test("a failed turn keeps the step it stopped at and says who stopped and why", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    who: "The explorer",
    onChange: () => {},
  });
  const turn = talk.answer("Hello", undefined, RIGHTS);
  held.report("Reading src/pay.ts");
  held.end({ ok: false, text: "", error: "" });
  await turn;
  assert.equal(talk.step, 1);
  assert.equal(talk.writing, null);
  assert.equal(
    talk.problem,
    "The explorer stopped: no reason given. Try again.",
  );
});

test("the owner's last words are taken back only when the answer failed", async () => {
  const held = reporting();
  const talk = new Talk({ claude: held.claude, cwd: "/p", onChange: () => {} });
  assert.equal(talk.takeBack(), null);
  const turn = talk.answer(talk.heard("Make it blue") ?? "", undefined, RIGHTS);
  assert.equal(talk.takeBack(), null, "not while it answers");
  held.end({ ok: false, text: "", error: "boom" });
  await turn;
  assert.equal(talk.takeBack(), "Make it blue");
  assert.deepEqual(talk.messages, []);
});

test("Try again says the last words again once, and the steps start over", async () => {
  const factory = await explorationsFactory();
  try {
    await factory.press("/say", { id: "X-1", text: "Where should it go?" });
    const failed = await factory.settled("X-1");
    assert.match(failed.talk.problem ?? "", /not on this computer/);
    const said = (page: typeof failed) =>
      page.talk.messages.filter((m) => m.text === "Where should it go?");
    assert.equal(said(failed).length, 1);
    await factory.press("/again", { id: "X-1" });
    const second = await factory.settled("X-1");
    assert.equal(factory.seen.length, 2);
    assert.match(factory.seen[1]?.prompt ?? "", /^Where should it go\?/);
    assert.equal(said(second).length, 1);
    assert.equal(second.talk.messages.at(-1)?.text, "Where should it go?");
    assert.equal(second.talk.step, 0);
  } finally {
    await factory.close();
  }
});

test("the explorer's words keep the steps it took between them, in order", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Make it calmer", undefined, RIGHTS);
  held.write("I'll ask Tinker.");
  held.report("I'll ask Tinker.");
  held.report("Using change prototype (setup)");
  assert.equal(
    talk.writing,
    "I'll ask Tinker.\n\n<!-- step: change_prototype -->",
  );
  // A new answer after the step starts its words afresh.
  held.write("Tinker");
  held.write("Tinker is on it. Looking at A");
  held.report("Using look at board (setup)");
  held.report("Using look at board (setup)");
  // What a step was about goes with it: the drawing's title, the file.
  held.report("Using draw (setup): The thank-you page");
  held.report("Reading src/pay.ts");
  held.report("Searching for “card”");
  held.write("A works.");
  held.end({ ok: true, text: "A works." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    [
      "I'll ask Tinker.",
      "<!-- step: change_prototype -->",
      "Tinker is on it. Looking at A",
      "<!-- step: look_at_board -->",
      "<!-- step: draw | The thank-you page -->",
      "<!-- step: read | src/pay.ts -->",
      "<!-- step: read | “card” -->",
      "A works.",
    ].join("\n\n"),
  );
});

test("without kept steps, the answer is Claude Code's result as before", async () => {
  const held = reporting();
  const talk = new Talk({ claude: held.claude, cwd: "/p", onChange: () => {} });
  const turn = talk.answer("Hi", undefined, RIGHTS);
  held.write("Hello");
  held.report("Using look at board (setup)");
  assert.equal(talk.writing, "Hello");
  held.end({ ok: true, text: "Hello there." });
  await turn;
  assert.equal(talk.messages.at(-1)?.text, "Hello there.");
});

test("a turn the person did not start opens with what started it", async () => {
  const held = reporting();
  const talk = new Talk({ claude: held.claude, cwd: "/p", onChange: () => {} });
  talk.keepSteps();
  talk.opensWith("prototype_made");
  const turn = talk.answer(
    "(Not from the team: A is made.)",
    undefined,
    RIGHTS,
  );
  held.write("A is ready to try.");
  held.end({ ok: true, text: "A is ready to try." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    "<!-- step: prototype_made -->\n\nA is ready to try.",
  );
});

test("what the explorer does is sorted into a kind, drawing included, and never turned into words", async () => {
  const held = reporting();
  const talk = new Talk({ claude: held.claude, cwd: "/p", onChange: () => {} });
  const turn = talk.answer("Hello", undefined, RIGHTS);
  assert.equal(talk.doing, "start", "it opens on a step");
  held.report("Reading docs/reference/design-system.md");
  assert.equal(talk.doing, "read-design");
  assert.equal(talk.step, 1);
  held.report("Searching for “card”");
  assert.equal(talk.doing, "search");
  held.report("Using look at board (setup)");
  assert.equal(talk.doing, "unknown");
  assert.equal(talk.step, 1);
  held.report("Now, how ideas are kept");
  assert.equal(talk.doing, "unknown", "its own words change nothing");
  held.report("Using add choice (setup)");
  assert.equal(talk.doing, "draw-choice", "drawing reaches the page");
  assert.equal(talk.step, 2);
  assert.equal(viewOf(talk, [], null).doing, "draw-choice");
  held.end({ ok: true, text: "Done." });
  await turn;
  assert.equal(viewOf(talk, [], null).doing, null);
});

test("the maker's run keeps the kind of its last action and leaves it for its own words", () => {
  const sets: Record<string, unknown>[] = [];
  const mode = {
    runOf: () => ({ steps: [] as string[] }),
    set: (_: string, __: string, change: Record<string, unknown>) => {
      sets.push(change);
    },
  } as unknown as PrototypeMode;
  const step = stepsInto(mode, "X-1", "A");
  step("Editing src/pay.tsx");
  step("Let me try the other way");
  assert.equal(sets[0]?.doing, "edit");
  assert.equal(sets[1] && "doing" in sets[1], false);
  assert.equal(sets[1]?.activity, "Let me try the other way");
});

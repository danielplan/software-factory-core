import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude, ClaudeResult, RunOptions } from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";
import { viewOf } from "../src/extensions/explorations/talk-view.ts";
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
  held.write("I'll ask Doodle.");
  held.report("I'll ask Doodle.");
  held.report("Using change prototype (setup)");
  assert.equal(
    talk.writing,
    "I'll ask Doodle.\n\n<!-- step: change_prototype -->",
  );
  // A new answer after the step starts its words afresh.
  held.write("Doodle");
  held.write("Doodle is on it. Looking at A");
  held.report("Using look at board (setup)");
  held.report("Using look at board (setup)");
  // What a step was about goes with it: the drawing's title, the file.
  held.report("Using draw (setup): The thank-you page");
  held.report("Reading src/pay.ts");
  held.report("Searching for “card”");
  // Doodle building: a file changed, a command run.
  held.report("Editing /Users/me/shop-prototypes/X-1/a/src/pay.tsx");
  held.report("Running: Start the app");
  held.report("Running the tests: pay.test.ts");
  held.report("Running a command");
  held.write("A works.");
  held.end({ ok: true, text: "A works." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    [
      "I'll ask Doodle.",
      "<!-- step: change_prototype -->",
      "Doodle is on it. Looking at A",
      "<!-- step: look_at_board -->",
      "<!-- step: draw | The thank-you page -->",
      "<!-- step: read | src/pay.ts -->",
      "<!-- step: read | “card” -->",
      "<!-- step: edit | a/src/pay.tsx -->",
      "<!-- step: run | Start the app -->",
      "<!-- step: run | pay.test.ts -->",
      "<!-- step: run -->",
      "A works.",
    ].join("\n\n"),
  );
});

test("a sketch the board refused is kept as a step that failed, not as drawn", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Draw it", undefined, RIGHTS);
  held.report("Using draw (setup): Grouped list");
  assert.equal(talk.writing, "<!-- step: draw | Grouped list -->");
  held.report("A tool failed: board.json does not fit");
  assert.equal(talk.writing, "<!-- step: draw_failed | Grouped list -->");
  // The same sketch tried again, and drawn this time.
  held.report("Using draw (setup): Grouped list");
  held.report("Using look at board (setup)");
  // A tool that failed which is not a drawing stays the step it was.
  held.report("A tool failed: no such thing");
  held.write("Done.");
  held.end({ ok: true, text: "Done." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    [
      "<!-- step: draw_failed | Grouped list -->",
      "<!-- step: draw | Grouped list -->",
      "<!-- step: look_at_board -->",
      "Done.",
    ].join("\n\n"),
  );
});

test("a quick question the box refused is not shown as asked", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Hello", undefined, RIGHTS);
  held.report("Using look at board (setup)");
  held.write("The board shows it.");
  held.report("Using ask (setup)");
  assert.match(talk.writing ?? "", /<!-- step: ask -->$/);
  held.report("A tool failed: “the ways” is still waiting");
  assert.equal(
    talk.writing,
    "<!-- step: look_at_board -->\n\nThe board shows it.",
  );
  // The question asked as words, and the box taking the next one.
  held.write("The board shows it.\n\nWhich do you prefer?");
  held.report("Using ask (setup)");
  held.end({ ok: true, text: "Which do you prefer?" });
  await turn;
  assert.match(talk.messages.at(-1)?.text ?? "", /Which do you prefer\?/);
});

test("words after a quick question that was shown are dropped, live and kept; steps after it stay", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Hello", undefined, RIGHTS);
  held.write("It reads the board again each time.");
  held.report("Using ask (setup)");
  const asked = "It reads the board again each time.\n\n<!-- step: ask -->";
  assert.equal(talk.writing, asked);
  // What Doodle writes after the question never shows, not even live.
  held.write("It reads the board again each time.\n\nQuestion's shown above.");
  assert.equal(talk.writing, asked);
  // Board and plan work after it is still kept.
  held.report("Using write card (setup)");
  assert.equal(talk.writing, `${asked}\n\n<!-- step: write_card -->`);
  held.write("Question's shown above. Tap one.");
  assert.equal(talk.writing, `${asked}\n\n<!-- step: write_card -->`);
  held.end({ ok: true, text: "Question's shown above. Tap one." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    `${asked}\n\n<!-- step: write_card -->`,
  );
  // The next turn starts over: its words show again.
  const again = talk.answer("More", undefined, RIGHTS);
  held.write("Thanks.");
  assert.equal(talk.writing, "Thanks.");
  held.end({ ok: true, text: "Thanks." });
  await again;
  assert.equal(talk.messages.at(-1)?.text, "Thanks.");
});

test("a drop that did not happen is not shown as dropped", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Drop it", undefined, RIGHTS);
  held.report("Using drop (setup)");
  held.report("A tool failed: Dropping failed, X-1 is still open");
  held.write("It is still open.");
  held.end({ ok: true, text: "It is still open." });
  await turn;
  assert.equal(talk.messages.at(-1)?.text, "It is still open.");
});

test("a turn of only a question keeps no words, and words after a refused question stay", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const only = talk.answer("Hello", undefined, RIGHTS);
  held.report("Using ask (setup)");
  held.write("Tap one.");
  held.end({ ok: true, text: "Tap one." });
  await only;
  assert.equal(talk.messages.at(-1)?.text, "<!-- step: ask -->");
  const refused = talk.answer("Again", undefined, RIGHTS);
  held.report("Using ask (setup)");
  held.report("A tool failed: “the ways” is still waiting");
  held.write("Which do you prefer?");
  assert.equal(talk.writing, "Which do you prefer?");
  held.end({ ok: true, text: "Which do you prefer?" });
  await refused;
  assert.equal(talk.messages.at(-1)?.text, "Which do you prefer?");
});

test("a question that says what it asks (its words come with the step) is handled the same", async () => {
  const held = reporting();
  const talk = new Talk({
    claude: held.claude,
    cwd: "/p",
    onChange: () => {},
  });
  talk.keepSteps();
  const turn = talk.answer("Hello", undefined, RIGHTS);
  held.write("It reads the board again.");
  held.report("Using ask (setup): Which do you prefer?");
  held.write("It reads the board again.\n\nQuestion's shown above.");
  assert.equal(
    talk.writing,
    "It reads the board again.\n\n<!-- step: ask | Which do you prefer? -->",
  );
  held.end({ ok: true, text: "Question's shown above." });
  await turn;
  assert.equal(
    talk.messages.at(-1)?.text,
    "It reads the board again.\n\n<!-- step: ask | Which do you prefer? -->",
  );
  // Refused: not shown as asked, and the words that follow stay.
  const refused = talk.answer("Again", undefined, RIGHTS);
  held.report("Using ask (setup): Which do you prefer?");
  held.report("A tool failed: “the ways” is still waiting");
  held.write("Which do you prefer?");
  assert.equal(talk.writing, "Which do you prefer?");
  held.end({ ok: true, text: "Which do you prefer?" });
  await refused;
  assert.equal(talk.messages.at(-1)?.text, "Which do you prefer?");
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

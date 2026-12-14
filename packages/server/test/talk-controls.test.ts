import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude, ClaudeResult, RunOptions } from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";

// The chat controls every kobold's conversation has: words said while it
// answers steer that answer, and Stop ends it.

const RIGHTS = { readOnly: true };

// A Claude Code whose turns end when the test says, with what it wrote so
// far; `tell` and `interrupt` only when asked for.
function heldClaude(can: { tell?: boolean; interrupt?: boolean }) {
  const prompts: string[] = [];
  const told: string[] = [];
  let ending: ((result: ClaudeResult) => void) | null = null;
  let options: RunOptions | null = null;
  const claude: Claude = {
    run(given) {
      prompts.push(given.prompt);
      options = given;
      return new Promise((resolve) => {
        ending = resolve;
      });
    },
    ...(can.tell
      ? {
          tell: (_session: string, message: string) => {
            told.push(message);
            return true;
          },
        }
      : {}),
    ...(can.interrupt
      ? {
          interrupt: () => {
            ending?.({ ok: false, text: "", error: "closed" });
            return true;
          },
        }
      : {}),
  };
  return {
    claude,
    prompts,
    told,
    write: (text: string) => options?.onText?.(text),
    takeIn: (count = 1) => options?.onTakenIn?.(count),
    end: (text: string, latest?: string) =>
      ending?.({ ok: true, text, ...(latest === undefined ? {} : { latest }) }),
  };
}

function talkOn(claude: Claude) {
  return new Talk({ claude, cwd: "/project", onChange: () => {} });
}

test("words said while the kobold answers go into its answer", async () => {
  const held = heldClaude({ tell: true });
  const talk = talkOn(held.claude);
  const turn = talk.answer(talk.heard("Make it blue") ?? "", undefined, RIGHTS);
  assert.equal(talk.heard("and round", " (attached)"), null);
  assert.deepEqual(held.told, ["and round (attached)"]);
  held.end("Blue and round.");
  await turn;
  // Never reported as taken in: it was in the turn, so it is not waiting.
  assert.deepEqual(
    talk.messages.map((m) => [m.text, m.waiting]),
    [
      ["Make it blue", undefined],
      ["Blue and round.", undefined],
      ["and round", undefined],
    ],
  );
  assert.equal(held.prompts.length, 1);
});

test("words said while the kobold works wait under its answer, then sit where it took them in", async () => {
  const held = heldClaude({ tell: true });
  const talk = talkOn(held.claude);
  const turn = talk.answer(talk.heard("Build it") ?? "", undefined, RIGHTS);
  held.write("Looking at the page.");
  talk.heard("make it blue");
  // Waiting: the answer so far is still one piece, the words under it.
  assert.deepEqual(
    talk.messages.map((m) => [m.text, m.waiting]),
    [
      ["Build it", undefined],
      ["make it blue", true],
    ],
  );
  assert.equal(talk.writing, "Looking at the page.");
  held.takeIn();
  assert.deepEqual(
    talk.messages.map((m) => [m.from, m.text, m.waiting]),
    [
      ["owner", "Build it", undefined],
      ["coach", "Looking at the page.", undefined],
      ["owner", "make it blue", undefined],
    ],
  );
  assert.equal(talk.writing, "");
  held.write("Blue it is.");
  held.end("Looking at the page.\n\nBlue it is.", "Blue it is.");
  await turn;
  assert.deepEqual(
    talk.messages.map((m) => m.text),
    ["Build it", "Looking at the page.", "make it blue", "Blue it is."],
  );
});

test("words taken in before the kobold wrote anything are not preceded by an empty answer", async () => {
  const held = heldClaude({ tell: true });
  const talk = talkOn(held.claude);
  const turn = talk.answer(talk.heard("Build it") ?? "", undefined, RIGHTS);
  talk.heard("blue please");
  held.takeIn();
  held.end("Blue.", "Blue.");
  await turn;
  assert.deepEqual(
    talk.messages.map((m) => m.from),
    ["owner", "owner", "coach"],
  );
});

test("words taken in keep the steps the kobold took before them where they happened", async () => {
  const held = heldClaude({ tell: true });
  const talk = talkOn(held.claude);
  talk.keepSteps();
  const turn = talk.answer(talk.heard("Build it") ?? "", undefined, RIGHTS);
  held.write("Reading the code.");
  talk.heard("use blue");
  held.takeIn();
  held.write("Blue.");
  held.end("Blue.", "Blue.");
  await turn;
  assert.deepEqual(
    talk.messages.map((m) => m.text),
    ["Build it", "Reading the code.", "use blue", "Blue."],
  );
});

test("words that cannot join the answer are answered right after it", async () => {
  const held = heldClaude({});
  const talk = talkOn(held.claude);
  const turn = talk.answer(talk.heard("Make it blue") ?? "", undefined, RIGHTS);
  assert.equal(talk.heard("and round"), null);
  assert.equal(talk.messages.at(-1)?.waiting, true);
  held.end("Blue.");
  await turn;
  assert.deepEqual(held.prompts, ["Make it blue", "and round"]);
  // Waiting no more: it is being answered.
  assert.equal(talk.messages.at(-1)?.waiting, undefined);
  assert.equal(talk.working, true);
  held.end("Round too.");
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(talk.working, false);
  assert.equal(talk.messages.at(-1)?.text, "Round too.");
});

test("Stop ends the answer, keeps what it wrote and shows no problem", async () => {
  const held = heldClaude({ interrupt: true });
  const talk = talkOn(held.claude);
  assert.equal(talk.stop(), false);
  const turn = talk.answer(talk.heard("Tell me all") ?? "", undefined, RIGHTS);
  held.write("First, the");
  assert.equal(talk.stop(), true);
  assert.equal(await turn, false);
  assert.equal(talk.working, false);
  assert.equal(talk.problem, null);
  assert.equal(talk.messages.at(-1)?.text, "First, the");
  void talk.answer("Go on", undefined, RIGHTS);
  assert.match(held.prompts.at(-1) ?? "", /I stopped your last answer/);
});

test("Stop is refused by a Claude Code that cannot stop a turn", () => {
  const held = heldClaude({});
  const talk = talkOn(held.claude);
  void talk.answer("Hello", undefined, RIGHTS);
  assert.equal(talk.stop(), false);
  assert.equal(talk.working, true);
});

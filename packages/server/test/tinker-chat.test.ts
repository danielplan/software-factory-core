import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { Claude, ClaudeResult } from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";
import {
  spokenOf,
  TinkerInChat,
} from "../src/extensions/explorations/tinker-chat.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Tinker is a member of the exploration's chat: it says in a message of its
// own what it starts, what is next in line and how it went, and Doodle takes
// no turn for it, hearing of it with the team's next words.

// A Claude Code whose turn ends when the test says.
function heldClaude() {
  let ending: ((result: ClaudeResult) => void) | null = null;
  const claude: Claude = {
    run: () =>
      new Promise((resolve) => {
        ending = resolve;
      }),
  };
  return { claude, end: (text: string) => ending?.({ ok: true, text }) };
}

function chatOn(claude: Claude) {
  const talk = new Talk({ claude, cwd: "/project", onChange: () => {} });
  const pointed: string[] = [];
  const tinker = new TinkerInChat({
    talk: () => talk,
    point: (_id, thing) => pointed.push(thing),
    nameOf: (_id, key) => `The ${key} way`,
  });
  return { talk, tinker, pointed };
}

const RUNS = { page: "http://localhost:5200/", problem: null };

test("Tinker's message is live while it works, gets the change next in line, and says how it went", () => {
  const { talk, tinker, pointed } = chatOn(heldClaude().claude);
  tinker.started("X-1", "A", undefined);
  tinker.queued("X-1", "A", " Bigger button ");
  const working = talk.messages[0];
  assert.equal(working?.from, "tinker");
  assert.equal(working.text, "The A way");
  assert.equal(working.job?.act, "make");
  assert.equal(working.job.state, "working");
  assert.deepEqual(working.job.next, ["Bigger button"]);
  tinker.ready("X-1", "A", {
    name: "The A way",
    thing: "prototype-a",
    said: "Made the slots green.\n\nStates: empty\nOpens at: #slots",
    runs: RUNS,
  });
  const done = talk.messages[0];
  assert.equal(done?.job?.state, "done");
  assert.equal(done.text, "Made the slots green.");
  assert.equal(done.job.next, undefined);
  assert.equal(typeof done.job.seconds, "number");
  assert.deepEqual(pointed, ["prototype-a"]);
  // Doodle hears it once, with its next turn.
  const heard = tinker.news.take("X-1");
  assert.match(
    heard[0] ?? "",
    /finished prototype A .*starts and its page answers/,
  );
  assert.deepEqual(tinker.news.take("X-1"), []);
  // Its turn failed: it hears it again.
  tinker.news.giveBack("X-1", heard);
  assert.deepEqual(tinker.news.take("X-1"), heard);
});

test("a change that does not start, or could not be made, says so; the words asked stay", () => {
  const { talk, tinker } = chatOn(heldClaude().claude);
  tinker.started("X-1", "B", "Week view");
  tinker.ready("X-1", "B", {
    name: "changed: Week view",
    thing: "prototype-b",
    said: "",
    runs: { page: null, problem: "nothing answered" },
  });
  assert.equal(talk.messages[0]?.job?.state, "down");
  assert.equal(talk.messages[0].text, "Week view");
  tinker.started("X-1", "B", "Bigger");
  tinker.failed("X-1", "B", "git worktree failed");
  assert.equal(talk.messages[1]?.job?.state, "failed");
  assert.equal(talk.messages[1].job.act, "change");
  assert.equal(talk.messages[1].text, "Bigger");
  assert.match(
    tinker.news.take("X-1").join("\n"),
    /could not finish prototype B/,
  );
  // Done with no message of its own left (a new conversation): a new one.
  talk.messages = [];
  tinker.failed("X-1", "B", "stopped");
  assert.equal(talk.messages[0]?.job?.state, "failed");
});

test("picked up again after a restart, Tinker goes on in the same message", () => {
  const { talk, tinker } = chatOn(heldClaude().claude);
  tinker.started("X-1", "A", "Bigger");
  tinker.started("X-1", "A", "Bigger");
  assert.equal(talk.messages.length, 1);
});

test("what Tinker says while Doodle answers comes after Doodle's answer", async () => {
  const held = heldClaude();
  const { talk, tinker } = chatOn(held.claude);
  const answered = talk.answer("Make it green", undefined, { readOnly: true });
  tinker.started("X-1", "A", "Green button");
  assert.equal(talk.messages.length, 0);
  assert.equal(talk.after[0]?.from, "tinker");
  // Done before Doodle's line is: the same message, still after it.
  tinker.ready("X-1", "A", {
    name: "x",
    thing: "prototype-a",
    said: "Done.",
    runs: RUNS,
  });
  assert.equal(talk.after[0].job?.state, "done");
  held.end("Passed on to Tinker. About 30 s.");
  await answered;
  assert.deepEqual(
    talk.messages.map((one) => one.from),
    ["coach", "tinker"],
  );
  assert.deepEqual(talk.after, []);
});

test("Tinker's last words leave out the lines for the factory", () => {
  assert.equal(
    spokenOf("Read the code.\n\nMoved it.\n**States:** empty\nOpens at: #x"),
    "Moved it.",
  );
});

test("Tinker's last words in the chat say what it did, never the files for the build", () => {
  assert.equal(
    spokenOf(
      [
        "Read the code.",
        "",
        "The orders page now opens on the late ones; tap one to see why.",
        "For the build:",
        "- New: `late-list.tsx` under `web/src/orders/`.",
        "- Edited: `orders-page.tsx`.",
        "States: empty",
        "Opens at: /orders",
      ].join("\n"),
    ),
    "The orders page now opens on the late ones; tap one to see why.",
  );
  assert.equal(
    spokenOf("Moved the button.\nFor the build: edited `bar.tsx`."),
    "Moved the button.",
  );
});

test("a change asked while Tinker works is next in line, never a second run on the same copy; Doodle follows up once both are done", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["change_prototype", { prototype: "A", change: "Bigger button" }],
        ["change_prototype", { prototype: "A", change: "Bold title" }],
      ],
      reply: "Passed on to Tinker. About 30 s.",
    },
    { calls: [], reply: "Made the button bigger.\n\nOpens at: #build" },
    { calls: [], reply: "Made the title bold." },
    { calls: [], reply: "Should the title be bold everywhere?" },
  ]);
  try {
    await factory.press("/say", { id: "X-1", text: "Bigger, and bold" });
    const tinkers = async () =>
      (await factory.settled("X-1")).talk.messages.filter(
        (one) => one.from === "tinker",
      );
    for (;;) {
      const said = await tinkers();
      if (
        said.length === 2 &&
        said.every((one) => one.job?.state !== "working")
      )
        break;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const [first, second] = await tinkers();
    assert.equal(first?.text, "Made the button bigger.");
    assert.equal(first.job?.act, "change");
    assert.equal(second?.text, "Made the title bold.");
    // One after the other: the second run was asked only the waiting change.
    assert.match(factory.seen[1]?.prompt ?? "", /The change: Bigger button/);
    assert.match(factory.seen[2]?.prompt ?? "", /The change: Bold title/);
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /about 30 s for a small change/,
    );
    assert.match(factory.answers[0]?.[1] ?? "", /next in line/);
    // One turn of Doodle's, once Tinker has nothing left to do.
    while (factory.seen.length < 4)
      await new Promise((resolve) => setTimeout(resolve, 20));
    assert.match(
      factory.seen[3]?.prompt ?? "",
      /Your build is done and nobody/,
    );
    const page = await factory.settled("X-1");
    assert.deepEqual(
      page.talk.messages.slice(-5).map((one) => one.from),
      ["you", "kobold", "tinker", "tinker", "kobold"],
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(factory.seen.length, 4);
    // Kept in conversation.md with its job.
    const kept = readFileSync(
      join(factory.root, "kobble", "explorations", "X-1", "conversation.md"),
      "utf8",
    );
    assert.match(kept, /\*\*Tinker:\*\* <!-- job: \{.*"state":"down"/);
    assert.equal(
      factory.store
        .conversation("X-1")
        .messages.findLast((one) => one.from === "tinker")?.job?.prototype,
      "A",
    );
  } finally {
    await factory.close();
  }
});

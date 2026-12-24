import assert from "node:assert/strict";
import { chmodSync, existsSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { homeOf } from "../src/prototypes/copies.ts";
import { type Factory, SERVER } from "./prototype-helpers.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// "Drop it" said to Doodle drops the exploration, as the Drop button does
// (card #878).

const DROP = ["drop", { words: "Drop it" }] as [
  string,
  Record<string, unknown>,
];

async function answer(page: Factory["page"], id: string) {
  for (;;) {
    const now = await page(id);
    if (now.talk.writing === null) return now;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

// X-1 with prototype A open and running; its copy and its address.
async function opened(factory: Factory) {
  await factory.press("/open", { id: "X-1", key: "A" });
  for (;;) {
    const run = (await factory.page("X-1")).runs.find((r) => r.version === "A");
    if (run?.state === "running" && run.url)
      return {
        url: run.url,
        folder: join(homeOf(factory.project), "X-1", "a"),
      };
    assert.notEqual(run?.state, "failed", run?.problem ?? "");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

async function stopped(url: string): Promise<boolean> {
  for (let tries = 0; tries < 100; tries += 1) {
    try {
      await fetch(url);
    } catch {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return false;
}

const statusOf = (factory: Factory, id: string) =>
  factory.store.get("explorations", id)?.status;

async function say(factory: Factory, text: string) {
  await factory.press("/say", { id: "X-1", text });
  return answer(factory.page, "X-1");
}

test("the team's Drop it drops the exploration: its prototype stops, its copy goes, the last words stay", async () => {
  const factory = await explorationsFactory(
    [{ calls: [DROP], reply: "Dropped: we found it is not worth it." }],
    SERVER,
  );
  try {
    const { url, folder } = await opened(factory);
    const page = await say(factory, "Drop it");
    assert.match(factory.answers[0]?.[0] ?? "", /X-1 is dropped/);
    assert.equal(statusOf(factory, "X-1"), "dropped");
    assert.equal(existsSync(folder), false);
    assert.equal(await stopped(url), true);
    // The pretend Claude writes only the first letters of its reply.
    const last = page.talk.messages.at(-1);
    assert.match(last?.text ?? "", /step: drop[^]*Dropp/);
    assert.deepEqual(
      factory.store.conversation("X-1").messages.at(-1)?.text,
      last?.text,
    );
  } finally {
    await factory.close();
  }
});

test("without the team's own words the tool refuses", async () => {
  const factory = await explorationsFactory([
    { calls: [DROP], reply: "It is still open." },
    { calls: [["drop", { words: " " }]], reply: "Still open." },
  ]);
  try {
    await say(factory, "What did we find?");
    await say(factory, "Hm.");
    for (const said of factory.answers.flat())
      assert.match(said, /did not say that/);
    assert.equal(statusOf(factory, "X-1"), "exploring");
  } finally {
    await factory.close();
  }
});

test("words from before Doodle's last answer are not a word to drop now", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "Drop it, or keep going?" },
    { calls: [DROP], reply: "Still open." },
  ]);
  try {
    await say(factory, "Should we drop it?");
    await say(factory, "Keep going.");
    assert.match(factory.answers.at(-1)?.[0] ?? "", /did not say that/);
    assert.equal(statusOf(factory, "X-1"), "exploring");
  } finally {
    await factory.close();
  }
});

test("when dropping fails the exploration stays open and Doodle is told what to say", async () => {
  const factory = await explorationsFactory(
    [{ calls: [DROP], reply: "It is still open." }],
    SERVER,
  );
  const idea = join(homeOf(factory.project), "X-1");
  try {
    await opened(factory);
    chmodSync(idea, 0o555);
    await say(factory, "Drop it");
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /still open.*Drop button is at the top of the page/s,
    );
    assert.equal(statusOf(factory, "X-1"), "exploring");
  } finally {
    chmodSync(idea, 0o755);
    await factory.close();
  }
});

test("a prototype taken off the board stops at once; dropping then leaves nothing running or on the disk", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [["remove", { id: "prototype-a" }]],
        reply: "It is off the board.",
      },
      { calls: [DROP], reply: "Dropped." },
    ],
    SERVER,
  );
  try {
    const { url, folder } = await opened(factory);
    await say(factory, "Take the prototype off.");
    assert.equal(await stopped(url), true);
    assert.equal(existsSync(folder), true);
    await say(factory, "Drop it");
    assert.match(factory.answers[1]?.[0] ?? "", /X-1 is dropped/);
    assert.equal(statusOf(factory, "X-1"), "dropped");
    assert.equal(existsSync(folder), false);
  } finally {
    await factory.close();
  }
});

test("the Drop button stops a prototype no longer on the board, and leaves what the tool leaves", async () => {
  const factory = await explorationsFactory([], SERVER);
  try {
    const { url, folder } = await opened(factory);
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", {
      things: board.things.filter((one) => one.id !== "prototype-a"),
      links: board.links.filter((one) => one.to !== "prototype-a"),
    });
    const pressed = await factory.press("/drop", { id: "X-1" });
    assert.equal(pressed.status, 200);
    assert.equal(statusOf(factory, "X-1"), "dropped");
    assert.equal(existsSync(folder), false);
    assert.equal(await stopped(url), true);
  } finally {
    await factory.close();
  }
});

test("dropped in the turn that builds it: the turn's end does not bring the copy back", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [["prototype", { action: "start", prototype: "A" }], DROP],
        reply: "Dropped.",
      },
    ],
    SERVER,
  );
  try {
    const page = await say(factory, "Drop it");
    assert.match(factory.answers[0]?.[1] ?? "", /X-1 is dropped/);
    await new Promise((resolve) => setTimeout(resolve, 500));
    assert.equal(statusOf(factory, "X-1"), "dropped");
    assert.equal(existsSync(join(homeOf(factory.project), "X-1", "a")), false);
    assert.deepEqual(
      page.runs.filter((run) => run.making || run.state === "running"),
      [],
    );
  } finally {
    await factory.close();
  }
});

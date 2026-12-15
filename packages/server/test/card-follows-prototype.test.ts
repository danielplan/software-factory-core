import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { versionCopy } from "../src/prototypes/copies.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";
import { made, until, SERVER, type Factory } from "./prototype-helpers.ts";

// The card follows the prototype: a chat turn that changes the prototype
// leaves the card in line in the same turn, and a hand-off first keeps the
// copies' changes and rewrites the card.

const FIRST = {
  calls: [
    ["prototype", { action: "start", prototype: "A", change: "First look" }],
    [
      "plan",
      { area: "uiux", lines: [{ text: "Big black buttons", decided: true }] },
    ],
  ] as [string, Record<string, unknown>][],
  reply: "Built it.",
};

const REWRITE = JSON.stringify({
  areas: {
    uiux: {
      lines: [{ id: "l-1", text: "Small buttons, few black", agreed: true }],
      remove: [],
    },
  },
});

// Doodle's turn that edits the copy it already has, without starting it.
function editsCopy(factory: Factory, text: string, reply: string) {
  return {
    calls: () => {
      const copy = versionCopy(
        factory.project,
        "X-1",
        "A",
        made(factory, "A").branch,
      ).folder;
      writeFileSync(join(copy, "screen.txt"), text);
      return [];
    },
    reply,
  };
}

// Says it, and waits until the turn is over: the page shows no writing and
// the prototype's turn has been finished (its version is in its history).
async function settledAfter(factory: Factory, text: string, versions: number) {
  await factory.press("/say", { id: "X-1", text });
  await until(() => (made(factory, "A").history ?? []).length >= versions);
  await factory.settled("X-1");
}

test("a chat turn that changes the prototype and leaves the card alone gets the card written in the same turn", async () => {
  const turns: Parameters<typeof explorationsFactory>[0] = [FIRST];
  const factory = await explorationsFactory(turns, SERVER);
  turns.push(editsCopy(factory, "smaller", "Smaller buttons now."), {
    calls: [],
    reply: REWRITE,
  });
  try {
    inGit(factory.project);
    await settledAfter(factory, "Show me the buttons.", 1);
    assert.equal(factory.store.card("X-1")?.uiux[0]?.text, "Big black buttons");
    await settledAfter(factory, "Smaller buttons, please.", 2);
    await until(
      () =>
        factory.store.card("X-1")?.uiux[0]?.text === "Small buttons, few black",
    );
    // The turn's change is kept on the branch too.
    const branch = made(factory, "A").branch;
    assert.equal(
      git(factory.project, "show", `${branch}:screen.txt`),
      "smaller",
    );
    // What the card rewrite read: what the team said.
    assert.match(factory.seen[2]?.prompt ?? "", /Smaller buttons, please/);
  } finally {
    await factory.close();
  }
});

test("a turn in which Doodle wrote the card itself takes no second writing", async () => {
  const turns: Parameters<typeof explorationsFactory>[0] = [FIRST];
  const factory = await explorationsFactory(turns, SERVER);
  const wrote = editsCopy(factory, "smaller", "Smaller buttons now.");
  turns.push({
    ...wrote,
    calls: () => [
      ...wrote.calls(),
      ["plan", { area: "uiux", lines: [{ id: "l-1", text: "Small buttons" }] }],
    ],
  });
  try {
    inGit(factory.project);
    await settledAfter(factory, "Show me the buttons.", 1);
    await settledAfter(factory, "Smaller buttons, please.", 2);
    assert.equal(factory.store.card("X-1")?.uiux[0]?.text, "Small buttons");
    assert.equal(factory.seen.length, 2);
  } finally {
    await factory.close();
  }
});

test("a hand-off keeps the copy's changes, then rewrites the card, before anything is handed off", async () => {
  const turns: Parameters<typeof explorationsFactory>[0] = [FIRST];
  const factory = await explorationsFactory(turns, SERVER);
  turns.push({ calls: [], reply: REWRITE });
  try {
    inGit(factory.project);
    await settledAfter(factory, "Show me the buttons.", 1);
    const branch = made(factory, "A").branch;
    const copy = versionCopy(factory.project, "X-1", "A", branch).folder;
    // Left in the copy, never committed (what X-24 lost).
    writeFileSync(join(copy, "screen.txt"), "left behind");
    // No board is connected in this factory, so the hand-off itself stops;
    // what comes before it has been done.
    const handed = await factory.press("/hand-off", { id: "X-1" });
    assert.match(String(handed.body.error), /No board is connected yet/);
    assert.equal(
      git(factory.project, "show", `${branch}:screen.txt`),
      "left behind",
    );
    assert.equal(readFileSync(join(copy, "screen.txt"), "utf8"), "left behind");
    assert.equal(
      factory.store.card("X-1")?.uiux[0]?.text,
      "Small buttons, few black",
    );
    assert.equal(factory.store.get("explorations", "X-1")?.status, "exploring");
  } finally {
    await factory.close();
  }
});

test("a hand-off that cannot keep the copy's changes stops before the card is touched", async () => {
  const turns: Parameters<typeof explorationsFactory>[0] = [FIRST];
  const factory = await explorationsFactory(turns, SERVER);
  try {
    const origin = inGit(factory.project);
    await settledAfter(factory, "Show me the buttons.", 1);
    const branch = made(factory, "A").branch;
    const copy = versionCopy(factory.project, "X-1", "A", branch).folder;
    writeFileSync(join(copy, "screen.txt"), "left behind");
    git(factory.project, "remote", "set-url", "origin", `${origin}-gone`);
    const handed = await factory.press("/hand-off", { id: "X-1" });
    assert.match(
      String(handed.body.error),
      /Prototype A's changes could not be kept on proto\/X-1-a/,
    );
    // No Claude turn was spent on the card.
    assert.equal(factory.seen.length, 1);
    assert.equal(factory.store.card("X-1")?.uiux[0]?.text, "Big black buttons");
  } finally {
    await factory.close();
  }
});

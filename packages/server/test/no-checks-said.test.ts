import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { defineKit } from "@software-factory/core";

import { withPlan } from "../src/cards/cards.ts";
import { openOrUpdate } from "../src/extensions/factory/builder/pull-requests.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// A card says "every check passes" only when checks ran: when no product's
// verify command checks the code, it says no checks ran, why, and what to
// add; with a verify command it says what it always said.

const bare = defineKit({
  id: "web-kit",
  name: "Web kit",
  about: "A stand-in with no usual commands.",
  kind: "web-app",
  commands: {},
});

function aCard(): Map<number, Kept> {
  return new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add HELLO.md."),
        comments: [],
      },
    ],
  ]);
}

async function built(
  more: Parameters<typeof setUp>[5],
  commands: Record<string, string> = {},
) {
  const { copy } = await project(commands);
  const kept = aCard();
  const { claude } = pretendClaude((options) => {
    writeFileSync(join(options.cwd, "app", "HELLO.md"), "Hello");
    return "Added a greeting.\nSTATUS: done";
  });
  const { work } = setUp(kept, claude, copy, [true], 1, more);
  work.switch("build", true);
  await settled(work);
  return kept.get(2);
}

test("no verify command: ready for review says no checks ran, why, and what to add", async () => {
  const card = await built({ available: { kits: [bare], extensions: [] } });
  assert.equal(card?.stage, "review");
  const said = card.comments.at(-1)?.body ?? "";
  assert.match(said, /^Built, but no checks ran \(App has no verify command\)/);
  assert.match(said, /Add a `verify` command to the product's `product.json`/);
  assert.doesNotMatch(said, /every check/);
});

test("a verify command: ready for review says what it always said", async () => {
  const card = await built({});
  const said = card?.comments.at(-1)?.body ?? "";
  assert.match(said, /^Built, and every check passes: .* is ready for your/);
  assert.doesNotMatch(said, /no checks ran/);
});

test("merge on green that cannot merge leaves it for review, saying no checks ran", async () => {
  const card = await built({
    available: { kits: [bare], extensions: [] },
    mergeOnGreen: () => true,
  });
  const said = card?.comments.at(-1)?.body ?? "";
  assert.equal(card?.stage, "review");
  assert.match(said, /^Built, but no checks ran \(App has no verify command\)/);
  assert.match(said, /cannot merge it by itself, so it waits for you/);
  assert.doesNotMatch(said, /every check/);
});

test("main brought in on a pull request: the line says no checks ran when none did", async () => {
  const comments: string[] = [];
  const found = { number: 7, url: "u", state: "OPEN" };
  const prs = {
    baseBranch: () => Promise.resolve("main"),
    find: () => Promise.resolve(found),
    update: () => Promise.resolve(),
    comment: (_: number, text: string) => {
      comments.push(text);
      return Promise.resolve();
    },
    fileLink: () => "",
  };
  const card = { number: 2, title: "A" };
  const pullRequests = prs as never;
  const round = { text: "", pictures: [], since: undefined, proof: false };
  const nothing = { text: "", pictures: [], round };
  await openOrUpdate(
    pullRequests,
    card,
    nothing,
    undefined,
    "App has no verify command",
  );
  await openOrUpdate(pullRequests, card, nothing, undefined, null);
  assert.match(
    comments[0] ?? "",
    /no checks ran on it \(App has no verify command\)/,
  );
  assert.match(comments[1] ?? "", /every check passes on it/);
});

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Claude } from "@software-factory/core";

import { claimFile } from "../src/extensions/factory/builder/claims.ts";
import { withPlan } from "../src/cards/cards.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";

// One session in a working copy and on a card at a time, also between two
// Kobbles working the same copies.

const agreed = (title: string): Kept => ({
  title,
  stage: "todo",
  body: withPlan("Do it.", "Add a file."),
  comments: [],
});

const folder = () => mkdtempSync(join(tmpdir(), "claims-"));

test("a claim is held until given back; one left behind is taken over", () => {
  const file = join(folder(), "build");
  const first = claimFile(file);
  assert.ok(first);
  assert.equal(first.tookOver, false);
  assert.equal(claimFile(file), null);
  first.release();
  assert.equal(existsSync(file), false);

  // Its process is gone, or it was not touched for long.
  writeFileSync(file, "999999999 gone");
  const dead = claimFile(file);
  assert.ok(dead);
  assert.equal(dead.tookOver, true);
  dead.release();
  writeFileSync(file, `${String(process.pid)} old`);
  const long = new Date(Date.now() - 3_600_000);
  utimesSync(file, long, long);
  const old = claimFile(file);
  assert.ok(old);
  assert.equal(old.tookOver, true);
  old.release();
});

// A Claude whose sessions wait until let go.
function gated() {
  const inner = pretendClaude((options) => {
    if (options.prompt.includes("building card"))
      writeFileSync(join(options.cwd, "app", "NEW.md"), "New");
    return "Done.\nSTATUS: done";
  });
  let open: () => void = () => undefined;
  const gate = new Promise<void>((done) => (open = done));
  let begun = 0;
  const claude: Claude = {
    run: async (options) => {
      begun += 1;
      await gate;
      return await inner.claude.run(options);
    },
  };
  return {
    claude,
    begun: () => begun,
    open: () => {
      open();
    },
  };
}

const until = async (done: () => boolean) => {
  for (let i = 0; i < 400 && !done(); i++)
    await new Promise((next) => setTimeout(next, 25));
  assert.ok(done());
};

// Two Kobbles on the same copies, the first mid-session on card 2.
async function twoKobbles(second: Map<number, Kept>) {
  const { copy } = await project();
  const claims = folder();
  const shared = { claims, claimPollMs: 10, wait: () => Promise.resolve() };
  const kept = new Map<number, Kept>([[2, agreed("First")]]);
  const one = gated();
  const a = setUp(kept, one.claude, copy, [], 1, shared);
  a.work.switch("build", true);
  await until(() => one.begun() === 1);
  const two = gated();
  two.open();
  const b = setUp(
    second.size > 0 ? second : kept,
    two.claude,
    copy,
    [],
    1,
    shared,
    // The page hears each line of a job; without it none is kept.
    { onActivity: () => undefined },
  );
  b.work.switch("build", true);
  await until(() =>
    Boolean(b.work.view().builder.activity?.includes("waiting")),
  );
  return { a, b, one, two, kept };
}

async function finish({ a, b, one }: Awaited<ReturnType<typeof twoKobbles>>) {
  one.open();
  await settled(a.work);
  await settled(b.work);
  a.work.stop();
  b.work.stop();
}

test("another Kobble's session in the copy: the next one waits, then runs", async () => {
  const other = new Map<number, Kept>([[3, agreed("Second")]]);
  const both = await twoKobbles(other);
  assert.equal(both.two.begun(), 0);
  assert.match(
    both.b.work.view().builder.activity ?? "",
    /working in build: waiting/,
  );
  await finish(both);
  assert.equal(both.kept.get(2)?.stage, "review");
  assert.equal(other.get(3)?.stage, "review");
});

test("a card another Kobble is working on gets no second session", async () => {
  const both = await twoKobbles(new Map());
  assert.match(
    both.b.work.view().builder.activity ?? "",
    /working on #2: waiting/,
  );
  await finish(both);
  assert.equal(both.two.begun(), 0);
  assert.equal(both.kept.get(2)?.stage, "review");
});

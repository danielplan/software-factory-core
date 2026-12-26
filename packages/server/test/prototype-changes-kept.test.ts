import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";
import {
  builds,
  made,
  prototypesOf,
  SERVER,
  type Factory,
} from "./prototype-helpers.ts";

// Every prototype change is kept on the prototype's branch (decision 0091):
// Doodle's turn ends with whatever is in the copy committed and pushed, also
// when the turn changed the copy without starting the prototype again, and
// a hand-off keeps what is left before the copy goes.

// Runs a test on a factory with prototype A made and kept, and closes both.
async function inPrototype(
  run: (
    on: Awaited<ReturnType<typeof withPrototype>>,
    f: Factory,
  ) => Promise<void>,
): Promise<void> {
  const factory = await explorationsFactory([], SERVER);
  let on: Awaited<ReturnType<typeof withPrototype>> | null = null;
  try {
    on = await withPrototype(factory);
    await run(on, factory);
  } finally {
    on?.prototypes.close();
    await factory.close();
  }
}

async function withPrototype(factory: Factory) {
  const origin = inGit(factory.project);
  const { prototypes } = prototypesOf(factory);
  const x1 = explorationOf(factory.store, "X-1");
  await builds(
    prototypes,
    x1,
    { card: "prototype-a", change: "Say one" },
    { "screen.txt": "one" },
  );
  const copy = versionCopy(
    factory.project,
    "X-1",
    "A",
    made(factory, "A").branch,
  ).folder;
  const branch = made(factory, "A").branch;
  const onOrigin = (file: string) =>
    git(origin, "show", `${branch}:${file}`).trim();
  return { origin, prototypes, x1, copy, branch, onOrigin };
}

test("a turn that changes the prototype's copy without starting it leaves a pushed commit and a version", async () => {
  await inPrototype(
    async ({ prototypes, x1, copy, branch, onOrigin }, factory) => {
      const before = git(copy, "rev-parse", "HEAD").trim();
      // A chat turn: Doodle edits the files it knows are in the copy, and
      // says it compiles; it never asks for the prototype again.
      writeFileSync(join(copy, "screen.txt"), "two");
      writeFileSync(join(copy, "stack.txt"), "a stack for new signals");
      const kept = await prototypes.finish(x1, {
        said: "Smaller buttons.\n\nIt compiles: the buttons are smaller now.",
        problem: null,
      });
      assert.deepEqual(kept, ["A"]);
      const after = git(copy, "rev-parse", "HEAD").trim();
      assert.notEqual(after, before);
      assert.equal(git(copy, "status", "--porcelain").trim(), "");
      assert.equal(git(factory.project, "rev-parse", branch).trim(), after);
      assert.equal(onOrigin("screen.txt"), "two");
      assert.equal(onOrigin("stack.txt"), "a stack for new signals");
      // The prototype's card shows the latest kept change.
      const versions = made(factory, "A").history ?? [];
      assert.equal(versions.length, 2);
      assert.equal(versions[1]?.commit, after);
      assert.match(versions[1].what, /Smaller buttons/);
      // A turn that changed nothing keeps nothing.
      assert.deepEqual(
        await prototypes.finish(x1, { said: "Hello.", problem: null }),
        [],
      );
      assert.equal(git(copy, "rev-parse", "HEAD").trim(), after);
    },
  );
});

test("a hand-off keeps what is left in the copy first, and stops with a plain line when it cannot", async () => {
  await inPrototype(async ({ prototypes, origin, copy, onOrigin }, factory) => {
    writeFileSync(join(copy, "screen.txt"), "three");
    await prototypes.keepAll("X-1");
    assert.equal(git(copy, "status", "--porcelain").trim(), "");
    assert.equal(onOrigin("screen.txt"), "three");
    // A commit made but not pushed is pushed too.
    writeFileSync(join(copy, "screen.txt"), "four");
    git(copy, "add", ".");
    git(copy, "commit", "--quiet", "-m", "Not pushed");
    await prototypes.keepAll("X-1");
    assert.equal(onOrigin("screen.txt"), "four");
    // Origin refuses: nothing goes on, and the line says why.
    writeFileSync(join(copy, "screen.txt"), "five");
    git(factory.project, "remote", "set-url", "origin", `${origin}-gone`);
    await assert.rejects(
      prototypes.keepAll("X-1"),
      /Prototype A's changes could not be kept on proto\/X-1-a/,
    );
    // Nothing is lost meanwhile: the change is committed in the copy.
    assert.equal(git(copy, "status", "--porcelain").trim(), "");
    assert.equal(readFileSync(join(copy, "screen.txt"), "utf8"), "five");
  });
});

test("a copy with changes is pushed before it goes; one that cannot be stays", async () => {
  await inPrototype(async ({ prototypes, origin, copy, onOrigin }, factory) => {
    writeFileSync(join(copy, "screen.txt"), "unkept");
    git(factory.project, "remote", "set-url", "origin", `${origin}-gone`);
    await prototypes.removeAll("X-1");
    assert.equal(readFileSync(join(copy, "screen.txt"), "utf8"), "unkept");
    git(factory.project, "remote", "set-url", "origin", origin);
    await prototypes.removeAll("X-1");
    assert.equal(existsSync(copy), false);
    assert.equal(onOrigin("screen.txt"), "unkept");
    assert.match(
      git(factory.project, "branch", "--list", "proto/X-1-a"),
      /proto\/X-1-a/,
    );
  });
});

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { boardText } from "../src/extensions/explorations/board-things.ts";
import { withStartsFrom } from "../src/extensions/explorations/explore-from.ts";
import { prototypeOf } from "../src/extensions/explorations/versions.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";
import {
  made,
  prototypesOf,
  SERVER,
  tinker,
  until,
} from "./prototype-helpers.ts";

// Explore from here: the team picks an earlier version, and the next change
// starts from its code, a new version made on it, beside the current one;
// nothing later is lost, and Doodle and the Expert read where it starts.

test("a change explored from an earlier version is made on it, and nothing later is lost", async () => {
  const factory = await explorationsFactory([], SERVER);
  const claude = tinker([
    { "screen.txt": "one" },
    { "screen.txt": "two", "extra.txt": "only in two" },
    { "third.txt": "three" },
  ]);
  const { prototypes } = prototypesOf(factory, { claude });
  try {
    inGit(factory.project);
    const x1 = explorationOf(factory.store, "X-1");
    const versions = () => made(factory, "A").history ?? [];
    const free = () => !prototypes.mode.runOf("X-1", "A").making;
    prototypes.change(x1, "A", "Say one");
    await until(() => versions().length === 1 && free());
    prototypes.change(x1, "A", "Say two");
    await until(() => versions().length === 2 && free());
    const [first, second] = versions();
    assert.equal(second?.on, first?.commit);

    // Explore from the first version: the current one stays meanwhile.
    const picked = await factory.press("/explore-from", {
      id: "X-1",
      key: "A",
      commit: first?.commit,
    });
    assert.equal(picked.body.from, 1);
    assert.equal(made(factory, "A").startsFrom, first?.commit);
    assert.match(
      boardText(x1, factory.store.board("X-1")),
      /the team explores from version 1/,
    );

    prototypes.change(x1, "A", "Say three");
    await until(() => versions().length === 3 && free());
    const third = versions()[2];
    assert.equal(third?.kind, "changed");
    assert.equal(third.on, first?.commit);
    assert.equal(made(factory, "A").startsFrom, undefined);
    // Its code: the first version's, with the change.
    const copy = versionCopy(
      factory.project,
      "X-1",
      "A",
      made(factory, "A").branch,
    ).folder;
    assert.equal(readFileSync(join(copy, "screen.txt"), "utf8"), "one");
    assert.ok(!existsSync(join(copy, "extra.txt")));
    assert.equal(readFileSync(join(copy, "third.txt"), "utf8"), "three");
    // The second version is still in the branch's history.
    git(copy, "merge-base", "--is-ancestor", second?.commit ?? "", "HEAD");
    assert.match(
      boardText(x1, factory.store.board("X-1")),
      /3\. \S+ \S+ changed on version 1: Say three/,
    );
  } finally {
    prototypes.close();
    factory.close();
  }
});

test("exploring from the current version, or none, starts from it again", async () => {
  const factory = await explorationsFactory();
  try {
    inGit(factory.project);
    const commit = git(factory.project, "rev-parse", "proto/X-1-a").trim();
    const board = factory.store.board("X-1");
    const a = made(factory, "A");
    const versioned = {
      ...a,
      startsFrom: commit,
      history: [
        {
          at: new Date(0).toISOString(),
          kind: "made" as const,
          commit,
          what: "A",
        },
      ],
    };
    const on = { ...board, things: [versioned] };
    // The current version: it starts from it as always.
    const again = withStartsFrom(on, "A", commit);
    assert.equal(again.number, null);
    assert.equal(prototypeOf(again.board, "A")?.startsFrom, undefined);
    assert.equal(withStartsFrom(on, "A", "").number, null);
    assert.throws(() => withStartsFrom(on, "Z", ""), /no prototype Z/);
    assert.throws(() => withStartsFrom(on, "A", "abcdef1"), /no version/);
    const cleared = await factory.press("/explore-from", {
      id: "X-1",
      key: "A",
      commit: "",
    });
    assert.equal(cleared.status, 200);
  } finally {
    factory.close();
  }
});

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { PersonaTest } from "@software-factory/core";

import type { TestsPlug } from "../src/plugs/tests.ts";
import { LoggedStore } from "../src/kobble/logged-store.ts";
import { UsageLog } from "../src/kobble/usage-log.ts";
import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { boardText } from "../src/extensions/explorations/board-things.ts";
import { withThing } from "../src/extensions/explorations/board-things.ts";
import { currentOf, numbered } from "../src/extensions/explorations/history.ts";
import {
  pictureName,
  picturesFolder,
} from "../src/extensions/explorations/version-pictures.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import {
  made,
  prototypesOf,
  builds,
  SERVER,
  until,
  type Factory,
} from "./prototype-helpers.ts";
import { git, inGit } from "./git-project.ts";

// A prototype's history: every version Doodle builds is kept; a variant
// chosen leaves the others behind as a note; going back to a version is a
// new version with that version's code, so nothing later is lost, and it
// is refused while a persona tests the prototype.

test("every version Doodle builds is kept; going back is a new version with the old code, the later ones kept", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes, taken } = prototypesOf(factory);
  try {
    inGit(factory.project);
    const x1 = explorationOf(factory.store, "X-1");
    const versions = () => made(factory, "A").history ?? [];
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Say one" },
      { "screen.txt": "one" },
    );
    assert.equal(versions().length, 1);
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Say two" },
      { "screen.txt": "two", "extra.txt": "only in two" },
    );
    assert.equal(versions().length, 2);
    const [first, second] = versions();
    assert.equal(first?.kind, "changed");
    assert.equal(first.what, "Say one");
    assert.equal(first.said, "It now says one.");
    assert.equal(second?.what, "Say two");
    // Each version is photographed once it runs (no variants: one picture).
    await until(() => versions()[1]?.pictures?.length === 1);
    assert.ok(taken.length >= 2);
    const pictures = picturesFolder(factory.root, "X-1");
    assert.ok(
      existsSync(join(pictures, pictureName("A", second.commit ?? "", ""))),
    );

    // Back to the first version: its code again, on top of the second.
    await prototypes.goBack(x1, "A", first.commit ?? "");
    assert.equal(versions().length, 3);
    const back = versions()[2];
    assert.equal(back?.kind, "back");
    assert.equal(back.from, first.commit);
    const copy = versionCopy(
      factory.project,
      "X-1",
      "A",
      made(factory, "A").branch,
    ).folder;
    assert.equal(readFileSync(join(copy, "screen.txt"), "utf8"), "one");
    assert.ok(!existsSync(join(copy, "extra.txt")));
    const tree = (commit: string) =>
      git(copy, "rev-parse", `${commit}^{tree}`).trim();
    assert.equal(tree(back.commit ?? ""), tree(first.commit ?? ""));
    // Nothing is lost: the second version is the new one's parent.
    assert.equal(
      git(copy, "rev-parse", "HEAD^").trim(),
      git(copy, "rev-parse", second.commit ?? "").trim(),
    );
    assert.equal(back.pictures?.length, 1);
    // The board's list, numbered: the third is current.
    assert.deepEqual(
      numbered(made(factory, "A")).map((one) => one.number),
      [1, 2, 3],
    );
    assert.equal(currentOf(made(factory, "A"))?.number, 3);
    // And forth again to the second: a fourth version.
    await prototypes.goBack(x1, "A", second.commit ?? "");
    assert.equal(versions().length, 4);
    assert.equal(readFileSync(join(copy, "extra.txt"), "utf8"), "only in two");
  } finally {
    prototypes.close();
    await factory.close();
  }
});

// Prototype A with two variants, A and B, the choice's options.
function withVariants(factory: Factory): void {
  const board = factory.store.board("X-1");
  const a = made(factory, "A");
  factory.store.saveBoard(
    "X-1",
    withThing(board, {
      ...a,
      variants: [
        { key: "A", name: "Keep it on the phone", difference: "30 days" },
        { key: "B", name: "By email", difference: "a link" },
      ],
      variant: "A",
    }),
  );
}

test("Choose this one: the other variants go, the choice is marked, and a note says what was chosen over what", async () => {
  const factory = await explorationsFactory();
  try {
    withVariants(factory);
    const chosen = await factory.press("/choose-variant", {
      id: "X-1",
      key: "A",
      variant: "B",
    });
    assert.equal(chosen.status, 200);
    const a = made(factory, "A");
    // One variant left: the board shows no variant cards any more.
    assert.deepEqual(
      a.variants?.map((one) => one.key),
      ["B"],
    );
    assert.equal(a.variant, "B");
    const note = a.history?.find((one) => one.kind === "chose");
    assert.equal(note?.kept?.key, "B");
    assert.deepEqual(
      note.over?.map((one) => one.key),
      ["A"],
    );
    assert.equal(note.commit, undefined);
    assert.match(note.what, /Chose B \(“By email”\) over A/);
    const choice = factory.store
      .board("X-1")
      .things.find((one) => one.id === "choice-1");
    assert.ok(choice?.kind === "choice");
    assert.equal(choice.chosen, "B");
    // An unknown variant is refused.
    const wrong = await factory.press("/choose-variant", {
      id: "X-1",
      key: "A",
      variant: "Z",
    });
    assert.equal(wrong.status, 409);
  } finally {
    await factory.close();
  }
});

test("a variant chosen and a version gone back to are in the usage log", async () => {
  const factory = await explorationsFactory();
  const folder = mkdtempSync(join(tmpdir(), "usage-"));
  const store = new LoggedStore(
    factory.root,
    factory.project,
    new UsageLog(folder),
  );
  const { prototypes } = prototypesOf(factory, { store });
  try {
    inGit(factory.project);
    withVariants(factory);
    const x1 = explorationOf(store, "X-1");
    prototypes.choose(x1, "A", "A", "person");
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Say one" },
      { "screen.txt": "one" },
    );
    const first = (made(factory, "A").history ?? []).at(-1);
    await builds(
      prototypes,
      x1,
      { prototype: "A", change: "Say two" },
      { "screen.txt": "two" },
    );
    await prototypes.goBack(x1, "A", first?.commit ?? "");
    const events = readFileSync(join(folder, "usage.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    const chose = events.find((one) => one.event === "variant-chosen");
    assert.equal((chose?.kept as { key: string }).key, "A");
    assert.equal(chose?.by, "person");
    const restored = events.find((one) => one.event === "version-restored");
    assert.equal(restored?.version, 1);
    assert.equal(restored.from, first?.commit);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("going back is refused while a persona tests the prototype, then is made", async () => {
  const factory = await explorationsFactory();
  let status: PersonaTest["status"] = "running";
  const testing: TestsPlug = {
    of: (ids) => ids.map((id) => ({ id, status }) as PersonaTest),
    now: () => [],
    start: () => ({ id: "T-0009", status: "queued" }) as PersonaTest,
  };
  const { prototypes } = prototypesOf(factory, { testing });
  try {
    inGit(factory.project);
    // Prototype B has one version, its branch's commit; a persona tests it.
    const commit = git(factory.project, "rev-parse", "proto/X-1-b").trim();
    const b = made(factory, "B");
    factory.store.saveBoard(
      "X-1",
      withThing(factory.store.board("X-1"), {
        ...b,
        history: [
          { at: new Date(0).toISOString(), kind: "made", commit, what: "B" },
        ],
      }),
    );
    const x1 = explorationOf(factory.store, "X-1");
    await assert.rejects(
      prototypes.goBack(x1, "B", commit),
      /persona is testing prototype B/,
    );
    assert.equal(made(factory, "B").history?.length, 1);
    status = "done";
    await prototypes.goBack(x1, "B", commit);
    assert.equal(made(factory, "B").history?.length, 2);
    assert.equal(made(factory, "B").history?.[1]?.kind, "back");
    // An unknown version is refused.
    await assert.rejects(prototypes.goBack(x1, "B", "abcdef0"), /no version/);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("Doodle and the Expert read which version is current, and what came before", async () => {
  const factory = await explorationsFactory();
  try {
    const x1 = explorationOf(factory.store, "X-1");
    const a = made(factory, "A");
    const at = new Date(0).toISOString();
    const text = boardText(x1, {
      things: [
        {
          ...a,
          history: [
            { at, kind: "made", commit: "1111111", what: "Keep it" },
            { at, kind: "chose", what: "Chose B (“Email”) over A (“Phone”)" },
            { at, kind: "changed", commit: "2222222", what: "Bigger" },
            { at, kind: "back", commit: "3333333", what: "Went back to 1" },
          ],
        },
      ],
      links: [],
    });
    assert.match(
      text,
      /current version: 3 of 3 \(the team went back to an earlier one\)/,
    );
    assert.match(text, /1\. 1970-01-01 00:00 made: Keep it/);
    assert.match(text, /- 1970-01-01 00:00 chose: Chose B/);
    assert.match(text, /3\. 1970-01-01 00:00 back: Went back to 1/);
  } finally {
    await factory.close();
  }
});

test("Go back on the history, and a version's picture", async () => {
  const factory = await explorationsFactory();
  try {
    inGit(factory.project);
    const commit = git(factory.project, "rev-parse", "proto/X-1-a").trim();
    const a = made(factory, "A");
    factory.store.saveBoard(
      "X-1",
      withThing(factory.store.board("X-1"), {
        ...a,
        history: [
          {
            at: new Date(0).toISOString(),
            kind: "made",
            commit,
            what: "A",
            pictures: [""],
          },
        ],
      }),
    );
    const folder = picturesFolder(factory.root, "X-1");
    mkdirSync(folder, { recursive: true });
    const name = pictureName("A", commit, "");
    writeFileSync(join(folder, name), "png");
    const picture = (asked: string) =>
      fetch(
        `${factory.base}/api/kobble/explorations/version-picture?id=X-1&name=${asked}`,
      );
    assert.equal((await picture(name)).status, 200);
    assert.notEqual((await picture("../board.json")).status, 200);
    const back = await factory.press("/go-back", {
      id: "X-1",
      key: "A",
      commit,
    });
    assert.equal(back.status, 200);
    await until(() => made(factory, "A").history?.length === 2);
    const now = made(factory, "A").history?.[1];
    assert.equal(now?.kind, "back");
    // The same code, the same picture.
    assert.deepEqual(now.pictures, [""]);
    assert.ok(existsSync(join(folder, pictureName("A", now.commit ?? "", ""))));
  } finally {
    await factory.close();
  }
});

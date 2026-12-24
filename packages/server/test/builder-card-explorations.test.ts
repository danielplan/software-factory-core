import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import {
  cardExplorations,
  explorationFolder,
  explorationsSection,
} from "../src/cards/explorations.ts";
import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { git } from "./git-project.ts";

// A card names the exploration it was planned in by its folder in the
// project. A build copy has only what is committed, so the folder is copied
// to the builder.

const FOLDER = "factory/kobble/explorations/X-1";

function write(root: string, path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const folder = () => mkdtempSync(join(tmpdir(), "explored-"));

test("the builder is given the card's exploration, though it is not committed", async () => {
  const { source, copy } = await project();
  write(source, `${FOLDER}/conversation.md`, "we talked");
  write(source, `${FOLDER}/pictures/d1.png`, "drawn");
  const body = `Export.\n\nExplored in X-1: read \`${FOLDER}/\` when open.`;
  const kept = new Map<number, Kept>([
    [7, { title: "Export", stage: "todo", body, comments: [] }],
  ]);
  const { claude, prompts } = pretendClaude(() => null);
  const { work } = setUp(kept, claude, copy, [], 1, { project: source });
  work.switch("build", true);
  await settled(work);
  const told = /## The card's explorations[\s\S]*?- X-1: `([^`]+)`/.exec(
    prompts[0] ?? "",
  );
  assert.ok(told, prompts[0]);
  const at = told[1] ?? "";
  assert.ok(at.includes(join("factory", "scratch")), at);
  assert.equal(readFileSync(join(at, "conversation.md"), "utf8"), "we talked");
  assert.equal(readFileSync(join(at, "pictures/d1.png"), "utf8"), "drawn");
});

test("git sees none of the copy, even where scratch is not ignored", () => {
  const from = folder();
  const copy = folder();
  write(from, `${FOLDER}/conversation.md`, "we talked");
  git(copy, "init", "-q");
  cardExplorations(from, copy, [`${FOLDER}/`], explorationFolder(copy));
  const seen = git(copy, "status", "--porcelain", "--untracked-files=all");
  assert.equal(seen, "");
});

test("an exploration named by the hand-off's mark or in a comment is found, once", () => {
  const from = folder();
  const into = folder();
  write(from, `${FOLDER}/conversation.md`, "one");
  write(from, "factory/kobble/explorations/X-2/conversation.md", "two");
  const found = cardExplorations(
    from,
    folder(),
    [
      "<!-- factory:kobble exploration=X-1 prototype=none -->",
      `Look in ${FOLDER}/pictures/ and factory/kobble/explorations/X-2/`,
    ],
    into,
  );
  assert.deepEqual(
    found.map((one) => one.id),
    ["X-1", "X-2"],
  );
  assert.equal(readFileSync(join(into, "X-2/conversation.md"), "utf8"), "two");
});

test("a turn carried on gets the exploration as it is now", () => {
  const from = folder();
  const into = folder();
  write(from, `${FOLDER}/conversation.md`, "new");
  write(into, "X-1/gone.md", "old");
  cardExplorations(from, folder(), [`${FOLDER}/`], into);
  assert.equal(existsSync(join(into, "X-1/gone.md")), false);
});

test("one only the copy has is read there; one nowhere is said", () => {
  const copy = folder();
  write(copy, `${FOLDER}/conversation.md`, "committed");
  const found = cardExplorations(
    folder(),
    copy,
    [`${FOLDER}/ and factory/kobble/explorations/X-9/`],
    folder(),
  );
  assert.equal(found[0]?.folder, join(copy, FOLDER));
  assert.equal(found[1]?.folder, null);
  assert.match(explorationsSection(found), /X-9: could not be had/);
  assert.equal(explorationsSection([]), "");
});

test("a copy that fails is said, and does not stop the turn", () => {
  const from = folder();
  write(from, `${FOLDER}/conversation.md`, "we talked");
  write(from, "taken", "a file where the folder would go");
  const [one] = cardExplorations(
    from,
    folder(),
    [`${FOLDER}/`],
    join(from, "taken"),
  );
  assert.equal(one?.folder, null);
});

test("nothing is copied through a link out of the factory's folder", () => {
  const from = folder();
  const into = folder();
  write(from, "secret/key.txt", "secret");
  write(from, `${FOLDER}/conversation.md`, "fine");
  symlinkSync(join(from, "secret/key.txt"), join(from, FOLDER, "key.txt"));
  symlinkSync(
    join(from, "secret"),
    join(from, "factory/kobble/explorations/X-2"),
  );
  const found = cardExplorations(
    from,
    folder(),
    [`${FOLDER}/ factory/kobble/explorations/X-2/`],
    into,
  );
  assert.equal(existsSync(join(into, "X-1/conversation.md")), true);
  assert.equal(existsSync(join(into, "X-1/key.txt")), false);
  assert.equal(found[1]?.folder, null);
});

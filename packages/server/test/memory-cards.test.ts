import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { codeOf } from "../src/extensions/factory/builder/kept.ts";
import { holdsNewestMain } from "../src/extensions/factory/builder/merge-step.ts";
import { bringMemory } from "../src/memory/bring.ts";
import { ProjectUpdates } from "../src/updates/project-updates.ts";
import { type Computer, computers, PAGE } from "./memory-computers.ts";

const TASTE = "factory/memory/taste/borders.md";
const FACT = "factory/memory/facts/days.md";

// A card's copy of the first computer's project, on a branch of its own.
async function cardCopy(of: Computer, name: string) {
  const folder = join(of.folder, "..", name);
  await of.git(
    "worktree",
    "add",
    "--quiet",
    "-b",
    `factory/${name}`,
    folder,
    "origin/main",
  );
  return {
    folder,
    git: (...args: string[]) => run("git", ["-C", folder, ...args]),
  };
}

test("a card's branch takes the newest memory, also one started before, and keeps what it changed", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  const card = await cardCopy(first, "card");
  first.write(TASTE, "# Borders\n\nThin.\n\nMiddle.\n\nGrey.\n");
  await first.sync.tick();
  await bringMemory(card.folder);
  assert.equal(
    await card.git("show", `HEAD:${TASTE}`),
    "# Borders\n\nThin.\n\nMiddle.\n\nGrey.\n",
  );
  // Corrected in review, on the card's branch.
  await run("sh", [
    "-c",
    `cd "${card.folder}" && printf '# Borders\\n\\nNone.\\n\\nMiddle.\\n\\nGrey.\\n' > ${TASTE}`,
  ]);
  await card.git("commit", "--quiet", "-am", "correction");
  first.write(TASTE, "# Borders\n\nThin.\n\nMiddle.\n\nBlack.\n");
  await first.sync.tick();
  await bringMemory(card.folder);
  assert.equal(
    await card.git("show", `HEAD:${TASTE}`),
    "# Borders\n\nNone.\n\nMiddle.\n\nBlack.\n",
  );
  const head = await card.git("rev-parse", "HEAD");
  await bringMemory(card.folder);
  assert.equal(await card.git("rev-parse", "HEAD"), head);
});

test("a public project's card takes nothing that stays on this computer", async (t) => {
  const team = await computers(true);
  t.after(team.remove);
  const { first } = team;
  const card = await cardCopy(first, "card");
  first.write(TASTE, "# No borders\n");
  first.write(FACT, "# Busy on Mondays\n");
  await first.sync.tick();
  await bringMemory(card.folder);
  assert.equal(
    (await card.git("ls-files", "factory/memory/facts")).trim(),
    "factory/memory/facts/.gitkeep",
  );
  assert.ok(await card.git("show", `HEAD:${TASTE}`));
});

test("the memory alone never calls for the tests again or holds a merge", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first, second } = team;
  const card = await cardCopy(first, "card");
  const tested = await codeOf(card.folder);
  first.write(TASTE, "# No borders\n");
  await first.sync.tick();
  await bringMemory(card.folder);
  assert.equal(await codeOf(card.folder), tested);

  await second.git("pull", "--quiet");
  second.write(FACT, "# Busy on Mondays\n");
  await second.git("add", "-A");
  await second.git("commit", "--quiet", "-m", "by hand");
  await second.git("push", "--quiet", "origin", "main");
  assert.equal(await holdsNewestMain(card.folder, "main"), true);
  second.write("app.ts", "export {};\n");
  await second.git("add", "-A");
  await second.git("commit", "--quiet", "-m", "code");
  await second.git("push", "--quiet", "origin", "main");
  assert.equal(await holdsNewestMain(card.folder, "main"), false);
});

test("a person's change on main counts as the newest; old memory arriving there changes nothing", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first, second } = team;
  first.write(TASTE, "# Thin borders\n");
  await team.share(first);
  const old = first.read(TASTE) ?? "";
  first.write(TASTE, "# No borders\n");
  await team.share(first);
  // A card merges with the older words and a design page somebody corrected.
  await second.git("pull", "--quiet");
  second.write(TASTE, old);
  second.write(PAGE, "# Buttons\n\nSquare.\n");
  await second.git("add", "-A");
  await second.git("commit", "--quiet", "-m", "card");
  await second.git("push", "--quiet", "origin", "main");
  await team.look(first);
  assert.equal(first.read(TASTE), "# No borders\n");
  assert.match(first.read(PAGE) ?? "", /Square/);

  // The owner's folder is updated to that main, and keeps the newer words.
  await first.git("checkout", "--", PAGE);
  await first.git("clean", "-qf", "factory/memory");
  await first.git("merge", "--quiet", "--ff-only", "origin/main");
  await team.look(first);
  assert.equal(first.read(TASTE), "# No borders\n");

  // Written by hand: newer than anything said before.
  await second.git("pull", "--quiet");
  second.write(TASTE, "# Borders only in tables\n");
  await second.git("commit", "--quiet", "-am", "by hand");
  await second.git("push", "--quiet", "origin", "main");
  await team.look(first);
  assert.equal(first.read(TASTE), "# Borders only in tables\n");
});

test("an update of the owner's folder is not stopped by what was learned there, and keeps it", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first, second } = team;
  first.write(TASTE, "# Thin borders\n\nMiddle.\n\nGrey.\n");
  await team.share(first);
  await second.git("pull", "--quiet");
  second.write(TASTE, first.read(TASTE) ?? "");
  await second.git("add", "-A");
  await second.git("commit", "--quiet", "-m", "card");
  await second.git("push", "--quiet", "origin", "main");
  // Learned since, not on main yet: a new file and a changed one.
  first.write(TASTE, "# No borders\n\nMiddle.\n\nGrey.\n");
  first.write(FACT, "# Busy on Mondays\n");
  await first.sync.tick();

  const updates = new ProjectUpdates({ root: first.folder });
  assert.deepEqual(await updates.update(), { kind: "updated", count: 1 });
  await team.look(first);
  assert.match(first.read(TASTE) ?? "", /No borders/);
  assert.equal(first.read(FACT), "# Busy on Mondays\n");
});

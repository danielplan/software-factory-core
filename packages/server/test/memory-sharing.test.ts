import assert from "node:assert/strict";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { stateOf } from "../src/memory/state.ts";
import { computers, PAGE } from "./memory-computers.ts";

const TASTE = "factory/memory/taste/borders.md";

test("a change is pushed to a branch of its own a minute after the last one, never to main", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  await first.sync.tick();
  // Nothing new: no branch.
  team.wait(120_000);
  await first.sync.tick();
  assert.equal(await team.shared(TASTE), null);
  const main = await first.git("rev-parse", "origin/main");

  first.write(TASTE, "# No coloured borders\n");
  await first.sync.tick();
  team.wait(30_000);
  await first.sync.tick();
  assert.equal(await team.shared(TASTE), null);
  team.wait(31_000);
  await first.sync.tick();
  assert.equal(await team.shared(TASTE), "# No coloured borders\n");
  assert.match(
    await run("git", [
      "-C",
      team.origin,
      "log",
      "-1",
      "--format=%s",
      "factory/memory",
    ]),
    /\[skip ci\]/,
  );
  await first.git("fetch", "--quiet");
  assert.equal(await first.git("rev-parse", "origin/main"), main);
  // The project's own index and branch are as they were.
  assert.equal(await first.git("diff", "--cached", "--name-only"), "");
});

test("two computers keep each other's changes, in one file and in two; in the same place the newer holds", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first, second } = team;
  first.write(TASTE, "# Borders\n\nThin.\n\nMiddle.\n\nGrey.\n");
  await team.share(first);
  await team.look(second);
  assert.equal(second.read(TASTE), first.read(TASTE));

  first.write(TASTE, "# Borders\n\nNone.\n\nMiddle.\n\nGrey.\n");
  second.write(TASTE, "# Borders\n\nThin.\n\nMiddle.\n\nBlack.\n");
  second.write("factory/memory/facts/days.md", "# Busy on Mondays\n");
  await team.share(first);
  await team.share(second);
  await team.look(first);
  const both = "# Borders\n\nNone.\n\nMiddle.\n\nBlack.\n";
  assert.equal(second.read(TASTE), both);
  assert.equal(first.read(TASTE), both);
  assert.equal(
    first.read("factory/memory/facts/days.md"),
    "# Busy on Mondays\n",
  );

  first.write(TASTE, "# Borders\n\nDashed.\n\nMiddle.\n\nBlack.\n");
  await team.share(first);
  second.write(TASTE, "# Borders\n\nDotted.\n\nMiddle.\n\nBlack.\n");
  await team.share(second);
  assert.match(second.read(TASTE) ?? "", /Dotted/);
  await team.look(first);
  assert.match(first.read(TASTE) ?? "", /Dotted/);
  assert.match(stateOf(second.folder).notes.join(), /newer words hold/);
});

test("without internet the change waits and is pushed later", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  await first.git("remote", "set-url", "origin", `${team.origin}-gone`);
  first.write(TASTE, "# No borders\n");
  await team.share(first);
  assert.equal(await team.shared(TASTE), null);
  await first.git("remote", "set-url", "origin", team.origin);
  await team.look(first);
  assert.equal(await team.shared(TASTE), "# No borders\n");
});

test("a public project keeps facts/ and a folder somebody added here until it may be shared", async (t) => {
  const team = await computers(true);
  t.after(team.remove);
  const { first } = team;
  first.write(TASTE, "# No borders\n");
  first.write("factory/memory/rules/phone.md", "# Phone first\n");
  first.write("factory/memory/facts/days.md", "# Busy on Mondays\n");
  first.write("factory/memory/competitors/one.md", "# One rival\n");
  first.write(PAGE, "# Buttons\n\nSquare.\n");
  await team.share(first);
  assert.ok(await team.shared(TASTE));
  assert.ok(await team.shared("factory/memory/rules/phone.md"));
  assert.match((await team.shared(PAGE)) ?? "", /Square/);
  assert.equal(await team.shared("factory/memory/facts/days.md"), null);
  assert.equal(await team.shared("factory/memory/competitors/one.md"), null);
  assert.match(stateOf(first.folder).notes.join(), /facts.*May be shared/);

  const readme = first.read("factory/memory/README.md") ?? "";
  first.write("factory/memory/README.md", `${readme}\nMay be shared: facts/\n`);
  await team.share(first);
  assert.ok(await team.shared("factory/memory/facts/days.md"));
  assert.equal(await team.shared("factory/memory/competitors/one.md"), null);
});

test("a folder a team marks private stays here, public or not", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  first.write("factory/memory/README.md", "# Memory\n\nPrivate: `clients/`\n");
  first.write("factory/memory/clients/one.md", "# Big ones order late\n");
  await team.share(first);
  assert.ok(await team.shared("factory/memory/README.md"));
  assert.equal(await team.shared("factory/memory/clients/one.md"), null);
});

test("a name, an address and a key are never pushed", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  first.write(
    "factory/kobble/personas/bruno.json",
    JSON.stringify({
      id: "bruno",
      name: "Bruno Keller",
      place: "Office",
      about: "Orders lunch.",
      origin: "developer",
      customers: [],
    }),
  );
  first.write(TASTE, "# Borders\n");
  await team.share(first);
  const secrets = {
    "factory/memory/facts/name.md": "# Bruno likes it early\n",
    "factory/memory/facts/mail.md": "# Write to a.person@example.com\n",
    "factory/memory/facts/street.md": "# Deliver to 12 Baker Street\n",
    "factory/memory/facts/key.md": "# api_key=abcdef1234567890\n",
    [TASTE]: "# Borders\n\nBruno says none.\n",
  };
  for (const [path, text] of Object.entries(secrets)) first.write(path, text);
  await team.share(first);
  for (const path of Object.keys(secrets).slice(0, 4))
    assert.equal(await team.shared(path), null, path);
  assert.equal(await team.shared(TASTE), "# Borders\n");
  const notes = stateOf(first.folder).notes.join("\n");
  assert.match(notes, /name\.md holds a person's name/);
  assert.match(notes, /key\.md holds a key/);
  assert.doesNotMatch(notes, /abcdef/);
});

test("an empty, missing or odd file breaks nothing", async (t) => {
  const team = await computers();
  t.after(team.remove);
  const { first } = team;
  first.write("factory/memory/taste/empty.md", "");
  first.write("factory/memory/taste/binary.md", "a\0b");
  first.write("factory/memory/taste/huge.md", "a".repeat(200_000));
  first.write("factory/factory.json", "not json");
  await team.share(first);
  assert.equal(await team.shared("factory/memory/taste/empty.md"), "");
  assert.equal(await team.shared("factory/memory/taste/binary.md"), null);
  assert.equal(await team.shared("factory/memory/taste/huge.md"), null);
});

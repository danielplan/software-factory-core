import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

import {
  type Claude,
  type RunOptions,
  startMemory,
} from "@software-factory/core";

import { withMemory } from "../src/memory/agents.ts";
import { lookThroughNotes } from "../src/memory/private-notes.ts";
import { panelNotes, waitingNotes } from "../src/memory/state.ts";

const temp = mkdtempSync(join(tmpdir(), "memory-notes-"));
after(() => {
  rmSync(temp, { recursive: true, force: true });
});

function write(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

const project = join(temp, "acme");
startMemory(join(project, "factory"));
const home = join(temp, "claude");
const slug = project.replaceAll(/[^A-Za-z0-9]/g, "-");
const noteIn = (folder: string, name: string) =>
  join(home, "projects", folder, "memory", name);
write(noteIn(slug, "MEMORY.md"), "- index\n");
write(noteIn(slug, "days.md"), "---\ntype: project\n---\nBusy on Mondays.\n");
write(noteIn(slug, "who.md"), "---\nmetadata:\n  type: user\n---\nA person.\n");
write(noteIn(`${slug}-factory-copies-card-7`, "tmp.md"), "Tests need /tmp.\n");
write(noteIn(`${slug}-other`, "no.md"), "Another project.\n");

const asked: RunOptions[] = [];
const claude: Claude = {
  run: (options) => {
    asked.push(options);
    write(join(project, "docs/lessons/tmp.md"), "# /tmp\n");
    return Promise.resolve({ ok: true, text: "Done.\nMondays are busy." });
  },
};

test("the private notes are looked through once, and only read", async () => {
  await lookThroughNotes(withMemory(claude), project, home);
  await lookThroughNotes(withMemory(claude), project, home);
  assert.equal(asked.length, 1);
  const [options] = asked;
  assert.match(options?.prompt ?? "", /Busy on Mondays/);
  assert.match(options?.prompt ?? "", /Tests need \/tmp/);
  assert.match(options?.prompt ?? "", /## The shared memory/);
  assert.doesNotMatch(options?.prompt ?? "", /A person|Another project|index/);
  // It writes the memory and the lessons, never the notes.
  assert.deepEqual(
    options?.writable?.map((path) => path.slice(project.length + 1)).sort(),
    ["docs/lessons", "factory/memory"],
  );
  assert.match(readFileSync(noteIn(slug, "days.md"), "utf8"), /Busy/);
  // Only for information: Doodle's panel shows it, the chat does not.
  assert.deepEqual(waitingNotes(project).shown(), []);
  const [carried, ...more] = panelNotes(project);
  assert.match(JSON.stringify(carried), /"kind":"carried".*Mondays are busy/);
  assert.deepEqual(more, []);
  assert.deepEqual(waitingNotes(project).words, []);
});

test("an agent gets the rules in full and the other files by their first line", async () => {
  const memory = join(project, "factory/memory");
  write(join(memory, "rules/phone.md"), "# Phone first\n\nAlways.\n");
  write(join(memory, "clients/kind.md"), "# Offices order early\nMore.\n");
  const run = async (more: Partial<RunOptions>) => {
    asked.length = 0;
    await withMemory(claude).run({
      cwd: project,
      prompt: "Hello",
      readOnly: true,
      onActivity: () => {},
      ...more,
    });
    return asked[0]?.prompt ?? "";
  };
  const reading = await run({ tools: ["Read"] });
  assert.match(reading, /^Hello\n/);
  assert.match(reading, /# Phone first\n\nAlways\./);
  assert.match(reading, /clients\/kind\.md: Offices order early$/m);
  assert.doesNotMatch(reading, /More\./);
  assert.match(await run({ tools: [] }), /More\./);
});

test("a conversation gets the memory again only once it changed", async () => {
  const told = withMemory(claude);
  const turn = async (resume: boolean) => {
    asked.length = 0;
    await told.run({
      cwd: project,
      prompt: "x",
      readOnly: true,
      session: { id: "a", resume },
      onActivity: () => {},
    });
    return asked[0]?.prompt ?? "";
  };
  assert.notEqual(await turn(false), "x");
  assert.equal(await turn(true), "x");
  write(join(project, "factory/memory/rules/new.md"), "# New\n");
  assert.match(await turn(true), /# New/);
});

test("lines carried over from Sieve's page are looked through too, without any private note", async () => {
  const carried = join(temp, "carried");
  startMemory(join(carried, "factory"));
  write(
    join(carried, "factory/memory/taste/signals.md"),
    "# Tickets\n\n- ugh, shorter please.\n",
  );
  asked.length = 0;
  await lookThroughNotes(withMemory(claude), carried, join(temp, "none"));
  assert.equal(asked.length, 1);
  assert.match(
    asked[0]?.prompt ?? "",
    /carried over[^\n]*factory\/memory\/taste\/signals\.md[\s\S]*- ugh, shorter please\./,
  );
});

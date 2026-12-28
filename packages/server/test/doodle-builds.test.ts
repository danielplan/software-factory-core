import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Claude,
  type ClaudeResult,
  claudeArgs,
  type RunOptions,
} from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";
import { rightsFor } from "../src/extensions/explorations/turn-prompt.ts";

// Doodle builds the prototype itself, in its own turn: its session may edit
// and run commands in the prototype's copy only, and the words the team sends
// while it builds reach the running turn.

const project = join(mkdtempSync(join(tmpdir(), "doodle-")), "shop");

// Where the computer cannot hold a shell's limits (own-shell.test.ts tries
// the ones it can).
function rights() {
  return rightsFor({ root: project, project, exploration: "X-1" }, false);
}

test("Doodle's session edits and runs commands only in the idea's copies, never in the product's folder or in .env files", () => {
  const given = rights();
  assert.equal(given.editFolder, `${project}-prototypes/X-1`);
  for (const tool of ["Edit", "Write", "Bash"])
    assert.ok(given.tools?.includes(tool), `${tool} is there`);
  const args = claudeArgs({
    ...given,
    cwd: project,
    prompt: "Show me",
    readOnly: given.readOnly,
    onActivity: () => undefined,
  });
  // Edit and Write work in the copies' folder, and are refused in the
  // working copy (the product's own folder).
  assert.equal(
    args[args.indexOf("--add-dir") + 1],
    `${project}-prototypes/X-1`,
  );
  const refused = args.slice(args.indexOf("--disallowedTools") + 1);
  assert.ok(refused.includes(`Edit(/${project}/**)`));
  assert.ok(refused.includes("Edit(**/.env*)"));
  assert.ok(refused.includes("Write(**/.env*)"));
  assert.ok(refused.includes("Read(**/.env*)"));
  // ... and a command that names a .env file, not `process.env` in one.
  assert.ok(refused.includes("Bash(* .env*)"));
  assert.ok(refused.includes("Bash(*/.env*)"));
  assert.ok(!refused.includes("Bash(*.env*)"));
  // A command naming the product's own folder is refused too.
  assert.ok(refused.includes(`Bash(*${project}/*)`));
  // What the copy is built on: the maker's model setting, an hour at most.
  assert.ok((given.timeLimitMs ?? 0) >= 60 * 60_000);
  assert.ok(given.model);
});

test("words sent while Doodle builds reach the running turn, and Stop ends it", async () => {
  const told: string[] = [];
  let ending: ((result: ClaudeResult) => void) | null = null;
  let given: RunOptions | null = null;
  const claude: Claude = {
    run(options) {
      given = options;
      return new Promise((resolve) => {
        ending = resolve;
      });
    },
    tell: (_session, message) => {
      told.push(message);
      return true;
    },
    interrupt: () => {
      ending?.({ ok: false, text: "", error: "closed" });
      return true;
    },
  };
  const talk = new Talk({ claude, cwd: project, onChange: () => undefined });
  const turn = talk.answer("Show me", undefined, rights());
  assert.ok((given as RunOptions | null)?.editFolder);
  // "Make the button green", sent mid-run: told into the turn, shown as
  // sent but waiting to be taken in, and no second turn starts.
  assert.equal(talk.heard("Make the button green"), null);
  assert.deepEqual(told, ["Make the button green"]);
  assert.equal(talk.messages.at(-1)?.text, "Make the button green");
  assert.equal(talk.messages.at(-1)?.waiting, true);
  // Stop ends the run; what Doodle had written stays.
  (given as RunOptions | null)?.onText?.("Building it now.");
  assert.equal(talk.stop(), true);
  assert.equal(await turn, false);
  assert.equal(talk.working, false);
  // What it wrote, then the words it never took in: no longer waiting.
  assert.deepEqual(
    talk.messages.map((m) => [m.text, m.waiting]),
    [
      ["Building it now.", undefined],
      ["Make the button green", undefined],
    ],
  );
});

test("where the computer can hold the limits, Doodle gets a shell of its own, with no list of commands and no refusal by their form", () => {
  const given = rightsFor({ root: project, project, exploration: "X-1" }, true);
  assert.deepEqual(
    {
      project: given.shell?.project,
      copies: given.shell?.copies,
      allCopies: given.shell?.allCopies,
      branches: given.shell?.branches,
      outside: given.shell?.env.FACTORY_OUTSIDE,
    },
    {
      project,
      copies: `${project}-prototypes/X-1`,
      allCopies: `${project}-prototypes`,
      branches: "factory/X-1",
      outside: "made-up",
    },
  );
  assert.match(given.shell?.env.NODE_OPTIONS ?? "", /outside\/guard\./);
  assert.equal(given.allow, undefined);
  // Nothing is refused there, so it is not told what is.
  assert.equal(given.ownFolder, undefined);
  assert.ok(given.deny?.every((rule) => rule.includes(".env")));
  const args = claudeArgs({
    ...given,
    cwd: project,
    prompt: "",
    readOnly: true,
    onActivity: () => undefined,
  });
  const refused = args.slice(args.indexOf("--disallowedTools") + 1);
  assert.ok(!refused.includes("Bash(sleep *)"));
  assert.ok(refused.includes("Bash(git push *)"));
  assert.ok(refused.includes("Bash(gh *)"));
});

// Doodle's rights, judged the way Claude Code judges them: a rule of the
// arguments it gets that matches refuses (a refusal wins), a command is run
// when each of its parts matches an allowed one, and an edit lands when its
// path is in the copies folder (`--add-dir`).
function valuesOf(args: string[], option: string): string[] {
  const from = args.indexOf(option) + 1;
  const end = args.findIndex((arg, at) => at >= from && arg.startsWith("--"));
  return args.slice(from, end < 0 ? args.length : end);
}

function pathRule(rule: string): RegExp {
  const glob = rule
    .replace(/^\/\//, "/")
    .replace(/[.+^${}()|[\]\\]/g, "\\$&")
    .replace(/\*\*\//g, "(?:.*/)?")
    .replace(/\*\*/g, ".*")
    .replace(/(?<!\.)\*/g, "[^/]*");
  return new RegExp(`^${glob}$`);
}

function commandRule(rule: string): RegExp {
  return new RegExp(
    `^${rule.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`,
  );
}

function judge() {
  const given = rights();
  const args = claudeArgs({
    ...given,
    cwd: project,
    prompt: "",
    readOnly: given.readOnly,
    onActivity: () => undefined,
  });
  const allowed = valuesOf(args, "--allowedTools");
  const refused = valuesOf(args, "--disallowedTools");
  const rules = (list: string[], tool: string) =>
    list
      .map((rule) => new RegExp(`^${tool}\\((.*)\\)$`).exec(rule)?.[1])
      .filter((rule): rule is string => rule !== undefined);
  const parts = (command: string) =>
    command
      .split(/&&|\|\||;|\|/)
      .map((one) => one.trim())
      .filter(Boolean);
  return {
    // A command, run from a shell in `from`.
    runs(command: string): boolean {
      const denied = rules(refused, "Bash").map(commandRule);
      const permitted = rules(allowed, "Bash").map(commandRule);
      if (
        [command, ...parts(command)].some((one) =>
          denied.some((r) => r.test(one)),
        )
      )
        return false;
      return parts(command).every((one) => permitted.some((r) => r.test(one)));
    },
    // An edit of a file (named from the shell's folder `from`).
    edits(file: string, from: string): boolean {
      const path = file.startsWith("/") ? file : join(from, file);
      if (rules(refused, "Edit").some((rule) => pathRule(rule).test(path)))
        return false;
      return path.startsWith(`${project}-prototypes/X-1/`);
    },
    reads(file: string): boolean {
      return !rules(refused, "Read").some((rule) => pathRule(rule).test(file));
    },
  };
}

const copy = `${project}-prototypes/X-1/a`;

test("Doodle edits any file in its copy, wherever its shell is, and never one in the main checkout or a .env file", () => {
  const doodle = judge();
  // After a `cd` into the copy, and by full path from anywhere.
  assert.ok(doodle.edits("src/App.svelte", copy));
  assert.ok(doodle.edits(`${copy}/src/App.svelte`, project));
  assert.ok(doodle.edits("./src/lib/New.svelte", `${copy}/src`));
  // The main checkout, by full path or from a shell in it.
  assert.ok(!doodle.edits(`${project}/src/App.svelte`, copy));
  assert.ok(!doodle.edits("src/App.svelte", project));
  // A .env file, even in the copy.
  assert.ok(!doodle.edits(`${copy}/.env`, copy));
  assert.ok(!doodle.edits(".env.local", copy));
  assert.ok(!doodle.reads(`${copy}/.env`));
  assert.ok(doodle.reads(`${copy}/src/environment.ts`));
});

test("Doodle runs the commands a build needs in its copy, and none on the main checkout, a .env file or the main branch", () => {
  const doodle = judge();
  for (const command of [
    `cd ${copy} && npm install`,
    `cd ${copy} && npm run dev`,
    `npm --prefix ${copy} install svelte-motion`,
    `npx --prefix ${copy} vite build`,
    `git -C ${copy} status`,
    `git -C ${copy} diff --stat`,
    `sed -i '' 's/old/new/' ${copy}/src/App.svelte`,
    `cd ${copy} && node scripts/fix.mjs && npm test`,
    `node -e "console.log(process.env.PORT)" `,
    `cd ${copy} && sed -i '' 's/import.meta.env.X/1/' src/a.ts`,
    `cd ${copy} && ./scripts/start.sh`,
  ])
    assert.ok(doodle.runs(command), command);
  for (const command of [
    `cat ${copy}/.env`,
    `cd ${copy} && cat .env.local`,
    `cd ${copy} && cp .env /tmp/x`,
    `npm --prefix ${project} install`,
    `cd ${project} && npm install`,
    `sed -i '' 's/a/b/' ${project}/src/App.svelte`,
    `git -C ${project} status`,
    "git push origin main",
    `git -C ${copy} push origin main`,
    `cd ${copy} && git push`,
    "gh pr create",
  ])
    assert.ok(!doodle.runs(command), command);
});

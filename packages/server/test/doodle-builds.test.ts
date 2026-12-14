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

function rights() {
  return rightsFor({ root: project, project, exploration: "X-1" });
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
  assert.ok(refused.includes("Bash(*.env*)"));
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
  // "Make the button green", sent mid-run: told into the turn, shown as sent,
  // and no second turn starts.
  assert.equal(talk.heard("Make the button green"), null);
  assert.deepEqual(told, ["Make the button green"]);
  assert.equal(talk.messages.at(-1)?.text, "Make the button green");
  // Stop ends the run; what Doodle had written stays.
  (given as RunOptions | null)?.onText?.("Building it now.");
  assert.equal(talk.stop(), true);
  assert.equal(await turn, false);
  assert.equal(talk.working, false);
  assert.equal(talk.messages.at(-1)?.text, "Building it now.");
});

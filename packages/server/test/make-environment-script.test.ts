import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

// The demo project `npm run` programs start on (scripts/make-environment.ts)
// has the skills and guides a real project has, committed with it, so the
// builder's copy of it can read the factory's guide (board.md) and a card
// built there can reach Review.

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

test("the demo project is made with the skills and guides in place, in the first commit", () => {
  const parent = mkdtempSync(join(tmpdir(), "make-environment-"));
  const folder = join(parent, "project");
  try {
    execFileSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--disable-warning=ExperimentalWarning",
        join(repo, "scripts", "make-environment.ts"),
        folder,
      ],
      { cwd: repo, stdio: "ignore" },
    );
    const committed = execFileSync(GIT, ["-C", folder, "ls-files"], {
      encoding: "utf8",
    }).split("\n");
    for (const agent of [".claude", ".agents"]) {
      assert.ok(
        existsSync(join(folder, agent, "skills", "factory", "board.md")),
      );
      assert.ok(committed.includes(`${agent}/skills/factory/board.md`));
      assert.ok(committed.includes(`${agent}/skills/implement/SKILL.md`));
    }
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
});

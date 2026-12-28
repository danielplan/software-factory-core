// docs-by-topic: leave as it is (it names the old folders on purpose).
import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { CORE_VERSION } from "@software-factory/core";
import { checkDocs } from "@software-factory/knowledge-base";

import { stateOf } from "../src/memory/state.ts";
import { topCommand } from "../src/top-commands.ts";
import { docsMovedByTopic } from "../src/upgrade/docs-moved-by-topic.ts";
import { upgradeFactory } from "../src/upgrade/upgrade.ts";
import { git, inGit } from "./git-project.ts";

// The move of a project's docs/ to the folders named by topic: the command,
// on a project in git, and the upgrade's step.

const index = (title: string, trail: string, body: string) =>
  `# ${title}\n\n${trail}**Type:** Index · Answers: where?\n\n${body}\n`;
const UP = "[Knowledge base](../index.md)\n\n";

const OLD_DOCS: Record<string, string> = {
  "docs/index.md": index(
    "Shop",
    "",
    [
      "Sorted by [Diátaxis](https://diataxis.fr):",
      "[a](tutorials/index.md) [b](how-to/index.md) [c](reference/index.md)",
      "[d](explanation/index.md) [e](decisions/index.md)",
    ].join("\n"),
  ),
  "docs/tutorials/index.md": index("Tutorials", UP, "None."),
  "docs/how-to/index.md": index("How-to guides", UP, "[Run](run.md)"),
  "docs/how-to/run.md":
    "# Run\n\n[Knowledge base](../index.md) · [How-to guides](index.md)\n\n" +
    "**Type:** How-to · Answers: how?\n\n" +
    "Start the shop with its start command, then open it.\n" +
    "It shows the made-up goods; nothing you buy there is sent to anyone.\n" +
    "Stop it with the same command when you are done looking around.\n\n" +
    "See [the cart](../reference/features/cart.md).\n",
  "docs/reference/index.md": index(
    "Reference",
    UP,
    "[Features](features/index.md)",
  ),
  "docs/reference/features/index.md": index(
    "Features",
    "[Knowledge base](../../index.md) · [Reference](../index.md)\n\n",
    "[Cart](cart.md)",
  ),
  "docs/reference/features/cart.md":
    "# Cart\n\n[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)\n\n**Type:** Reference · Answers: what?\n",
  "docs/explanation/index.md": index("Explanation", UP, "Why it is so."),
  "docs/decisions/index.md": index("Decisions", UP, "None."),
};

function project(files: Record<string, string> = OLD_DOCS): string {
  const folder = join(mkdtempSync(join(tmpdir(), "by-topic-")), "shop");
  const all = {
    "factory/factory.json": `${JSON.stringify(
      {
        name: "Shop",
        core: "0.13.0",
        tracker: "github",
        products: [],
        design: ["docs/reference/features/cart.md"],
      },
      null,
      2,
    )}\n`,
    "src/cart.ts": "// See docs/reference/features/cart.md.\n",
    ...files,
  };
  for (const [file, text] of Object.entries(all)) {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), text);
  }
  return folder;
}

async function run(folder: string, ...more: string[]) {
  const lines: string[] = [];
  const code = await topCommand(["docs-by-topic", ...more], folder, (line) =>
    lines.push(line),
  );
  return { code, said: lines.join("\n") };
}

const read = (folder: string, file: string) =>
  readFileSync(join(folder, file), "utf8");

test("the command shows first, then moves with git and says what it did; again there is nothing to do", async () => {
  const folder = project();
  inGit(folder);
  const look = await run(folder, "--dry-run");
  assert.equal(look.code, 0);
  assert.match(look.said, /nothing is changed\. Without --dry-run/);
  assert.equal(git(folder, "status", "--porcelain"), "");

  const { code, said } = await run(folder);
  assert.equal(code, 0);
  assert.equal(
    said,
    [
      "Moved 7 pages of docs/ into the folders named by topic, as on the Docs page.",
      "Corrected links and paths in 7 files.",
      "Brought docs/explanation/index.md and docs/reference/index.md together in docs/built/index.md.",
      "Brought docs/how-to/index.md and docs/tutorials/index.md together in docs/guides/index.md.",
      "\nStill needs a person:",
      "- docs/index.md explains the old folders in your own words: say there how the folders are named now (design/, features/, built/, guides/, decisions/, lessons/).",
      "\nLook at the changes, then commit them.",
    ].join("\n"),
  );
  assert.equal(
    look.said.split("\n").slice(0, -1).join("\n"),
    said.split("\n").slice(0, -1).join("\n"),
  );
  assert.ok(!existsSync(join(folder, "docs/reference")));
  assert.match(
    git(folder, "status", "--porcelain"),
    /^R {2}docs\/how-to\/run\.md -> docs\/guides\/run\.md$/m,
  );
  assert.equal(git(folder, "diff"), "");
  assert.equal(read(folder, "src/cart.ts"), "// See docs/features/cart.md.\n");
  assert.match(
    read(folder, "factory/factory.json"),
    /"docs\/features\/cart\.md"/,
  );

  git(folder, "commit", "--quiet", "-m", "Moved");
  const again = await run(folder);
  assert.deepEqual(again, {
    code: 0,
    said: "Nothing to do: the docs are in the folders named by topic already.",
  });
});

test("the command changes nothing where the move could not be taken back", async () => {
  const folder = project();
  assert.match((await run(folder)).said, /not in git/);
  inGit(folder);
  writeFileSync(join(folder, "src/cart.ts"), "// mine\n");
  const changed = await run(folder);
  assert.equal(changed.code, 1);
  assert.match(changed.said, /changes that are not committed yet/);
  assert.equal(git(folder, "status", "--porcelain"), " M src/cart.ts\n");
  const none = project({});
  inGit(none);
  assert.match((await run(none)).said, /There is no docs\/ folder/);
  const elsewhere = mkdtempSync(join(tmpdir(), "none-"));
  assert.match((await run(elsewhere)).said, /no factory here/);
});

test("the upgrade moves the docs of a project from before 0.14.1, changed files or not, and gives them their shape after", async () => {
  const folder = project();
  inGit(folder);
  writeFileSync(join(folder, "src/new.ts"), "// docs/how-to/run.md\n");
  const root = join(folder, "factory");
  const upgraded = await upgradeFactory({
    project: folder,
    root,
    kits: [],
    extensions: [],
  });
  assert.equal(upgraded.to, CORE_VERSION);
  assert.ok(
    upgraded.done.some((line) => line.startsWith("Moved 7 pages of docs/")),
  );
  for (const old of ["reference", "how-to", "explanation", "tutorials"])
    assert.ok(!existsSync(join(folder, "docs", old)), old);
  assert.equal(read(folder, "src/new.ts"), "// docs/guides/run.md\n");
  // The shape's missing pages come after the move, and none over a page.
  assert.ok(existsSync(join(folder, "docs/lessons/index.md")));
  assert.match(read(folder, "docs/built/index.md"), /Why it is so\./);
  const said = await checkDocs(join(folder, "docs"), { knowledgeBase: true });
  assert.deepEqual(
    said
      .filter(({ hint, message }) => !hint && !message.startsWith("Orphan"))
      .map(({ file, message }) => `${file}: ${message}`),
    [],
  );
  // What only a person can link: the new empty pages.
  assert.deepEqual(docsMovedByTopic({ project: folder }), {
    done: [],
    left: [],
  });
});

test("a move that is stopped half-way puts everything back, and the upgrade says so", () => {
  const folder = project();
  chmodSync(join(folder, "src/cart.ts"), 0o444);
  const { done, left } = docsMovedByTopic({ project: folder });
  assert.deepEqual(done, []);
  assert.match(
    left[0] ?? "",
    /could not be moved.*everything was put back as it was/,
  );
  for (const [file, text] of Object.entries(OLD_DOCS))
    assert.equal(read(folder, file), text);
  assert.ok(!existsSync(join(folder, "docs/built/index.md")));
});

test("a lesson shared with the memory is still found after the move", () => {
  const folder = project({ "docs/lessons/a.md": "# A\n" });
  mkdirSync(join(folder, "factory/settings"));
  writeFileSync(
    join(folder, "factory/settings/memory.json"),
    JSON.stringify({
      lessons: ["docs/reference/lessons/a.md", "docs/reference/lessons/b.md"],
    }),
  );
  // One that is in neither place keeps its old path.
  assert.deepEqual(stateOf(folder).lessons, [
    "docs/lessons/a.md",
    "docs/reference/lessons/b.md",
  ]);
});

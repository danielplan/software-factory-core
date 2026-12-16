import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import { checksFor } from "../src/extensions/factory/builder/checks.ts";
import { uncheckedReason } from "../src/extensions/factory/builder/no-checks.ts";
import {
  type Graph,
  graphOf,
  planFor,
} from "../../../scripts/verify-kobble.ts";

// Kobble's own check runs what a change can reach: the packages that import
// a changed one, and everything when it cannot be told.

const graph: Graph = {
  imports: {
    core: [],
    kits: ["core"],
    server: ["core", "kits"],
    page: ["core", "server"],
    notes: [],
  },
  readers: { notes: ["packages/kits/test/notes.test.ts"] },
};

test("a change reaches the packages that import it, and only them", () => {
  const reach = (...files: string[]) => planFor(files, graph).packages;
  assert.deepEqual(reach("packages/core/src/a.ts"), [
    "core",
    "kits",
    "server",
    "page",
  ]);
  assert.deepEqual(reach("packages/kits/src/a.ts"), ["kits", "server", "page"]);
  assert.deepEqual(reach("packages/page/src/a.ts"), ["page"]);
  assert.deepEqual(reach("packages/notes/src/a.ts"), ["notes"]);
});

test("a test that reads a package's files by path runs when that package changes", () => {
  const plan = planFor(["packages/notes/rules/a.md"], graph);
  assert.deepEqual(plan.readers, ["packages/kits/test/notes.test.ts"]);
  // Not when its own package runs whole anyway.
  const whole = planFor(["packages/notes/a.ts", "packages/kits/a.ts"], graph);
  assert.deepEqual(whole.readers, []);
});

test("the docs and the factory's run files reach no package", () => {
  const plan = planFor(["docs/a.md", "factory/runs/issue-1-x.md"], graph);
  assert.deepEqual([plan.all, plan.packages], [false, []]);
});

test("what cannot be told is checked everywhere, and why", () => {
  const everywhere = Object.keys(graph.imports);
  for (const [changed, why] of [
    [["examples/acme/a.json"], /outside the packages/],
    [["package-lock.json"], /outside the packages/],
    [["packages/kits/package.json"], /a package's setup/],
    [[], /nothing is changed/],
    [null, /no branch to compare with/],
  ] as const) {
    const plan = planFor(changed ? [...changed] : changed, graph);
    assert.equal(plan.all, true);
    assert.deepEqual(plan.packages, everywhere);
    assert.match(plan.why, why);
  }
});

test("the packages' imports are read from their files", () => {
  const root = mkdtempSync(join(tmpdir(), "reach-"));
  const write = (path: string, text: string) => {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write("core/src/a.ts", "export const a = 1;\n");
  write("kits/src/b.ts", 'import { a } from "@software-factory/core";\n');
  write("page/src/c.ts", 'import { a } from "../../../core/src/a.ts";\n');
  write("page/test/d.test.ts", 'import "../../kits/src/b.ts";\n');
  write(
    "kits/test/e.test.ts",
    'const here = join(import.meta.dirname, "..", "..", "page");\n',
  );
  assert.deepEqual(graphOf(root), {
    imports: { core: [], kits: ["core"], page: ["core", "kits"] },
    readers: { page: ["packages/kits/test/e.test.ts"] },
  });
});

test("Kobble's own products are checked for a change in any of its packages", () => {
  const top = join(import.meta.dirname, "..", "..", "..");
  const available = { extensions: [], kits: allKits };
  for (const file of [
    "packages/server/src/api.ts",
    "packages/dashboard/src/main.tsx",
    "packages/core/src/index.ts",
    "packages/kits/src/index.ts",
    "packages/launcher/src/index.ts",
    "docs/index.md",
  ]) {
    const [check, ...more] = checksFor(top, available, [file]);
    assert.equal(more.length, 0, file);
    assert.match(check?.command ?? "", /scripts\/verify-kobble\.ts$/, file);
    assert.match(check?.recheck ?? "", /verify-kobble\.ts --again$/, file);
  }
  // The page and the server together: the suite runs once.
  assert.equal(
    checksFor(top, available, [
      "packages/server/src/api.ts",
      "packages/dashboard/src/main.tsx",
    ]).length,
    1,
  );
  assert.equal(
    uncheckedReason(top, available, ["packages/core/src/a.ts"]),
    null,
  );
});

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import { homeOf } from "../src/prototypes/copies.ts";
import { bringPackages } from "../src/prototypes/packages.ts";
import { inGit } from "./git-project.ts";

// A new prototype copy gets the project's installed packages, the root's and
// each package's, instead of installing them all from nothing.

function madeProject(): { project: string; copy: string } {
  const project = join(mkdtempSync(join(tmpdir(), "packages-")), "shop");
  mkdirSync(join(project, "apps", "web"), { recursive: true });
  writeFileSync(join(project, "package.json"), "{}\n");
  writeFileSync(join(project, "apps", "web", "package.json"), "{}\n");
  writeFileSync(join(project, ".gitignore"), "node_modules\n");
  inGit(project);
  for (const folder of ["", "apps/web"]) {
    mkdirSync(join(project, folder, "node_modules", "left-pad"), {
      recursive: true,
    });
    writeFileSync(
      join(project, folder, "node_modules", "left-pad", "index.js"),
      `// ${folder || "root"}\n`,
    );
  }
  const copy = join(homeOf(project), "X-1", "a");
  execFileSync(GIT, ["worktree", "add", "--quiet", "-b", "x", copy, "main"], {
    cwd: project,
  });
  return { project, copy };
}

const copyFolder = (from: string, to: string) => {
  cpSync(from, to, { recursive: true });
  return Promise.resolve();
};

test("the copy gets the root's and each package's installed packages", async () => {
  const { project, copy } = madeProject();
  await bringPackages(project, copy, copyFolder);
  assert.equal(
    readFileSync(join(copy, "node_modules/left-pad/index.js"), "utf8"),
    "// root\n",
  );
  assert.equal(
    readFileSync(join(copy, "apps/web/node_modules/left-pad/index.js"), "utf8"),
    "// apps/web\n",
  );
  assert.equal(existsSync(join(copy, "node_modules.cloning")), false);
});

test("packages the copy has already are kept", async () => {
  const { project, copy } = madeProject();
  mkdirSync(join(copy, "node_modules"));
  writeFileSync(join(copy, "node_modules", "own.txt"), "own\n");
  await bringPackages(project, copy, copyFolder);
  assert.equal(existsSync(join(copy, "node_modules", "left-pad")), false);
  assert.ok(existsSync(join(copy, "apps/web/node_modules/left-pad")));
});

test("where the disk cannot clone, nothing half-made is left", async () => {
  const { project, copy } = madeProject();
  await bringPackages(project, copy, (_from, to) => {
    mkdirSync(to, { recursive: true });
    return Promise.reject(new Error("No copy-on-write copies here."));
  });
  assert.equal(existsSync(join(copy, "node_modules")), false);
  assert.equal(existsSync(join(copy, "node_modules.cloning")), false);
});

test("a half clone that cannot be removed never fails the copy's start", async (t) => {
  if (process.getuid?.() === 0) {
    t.skip("root removes anything");
    return;
  }
  const { project, copy } = madeProject();
  const locked: string[] = [];
  t.after(() => {
    for (const folder of locked) chmodSync(folder, 0o700);
  });
  await bringPackages(project, copy, (_from, to) => {
    mkdirSync(to, { recursive: true });
    writeFileSync(join(to, "half.js"), "");
    chmodSync(to, 0o500);
    locked.push(to);
    return Promise.reject(new Error("The disk is full."));
  });
  assert.equal(existsSync(join(copy, "node_modules")), false);
});

test("two at once make one clone", async () => {
  const { project, copy } = madeProject();
  let clones = 0;
  const counted = (from: string, to: string) => {
    clones++;
    return copyFolder(from, to);
  };
  await Promise.all([
    bringPackages(project, copy, counted),
    bringPackages(project, copy, counted),
  ]);
  assert.equal(clones, 2); // the root's and apps/web's, once each
});

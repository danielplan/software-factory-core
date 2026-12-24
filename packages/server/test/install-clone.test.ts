import assert from "node:assert/strict";
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import type { Shell } from "../src/extensions/factory/builder/checks.ts";
import {
  installIfStale,
  type InstallTools,
} from "../src/extensions/factory/builder/install.ts";
import { git, inGit } from "./git-project.ts";

// A build copy takes its installed packages from another folder of the
// project that was installed from the same lock file (the project's own, or
// another copy), instead of running `npm ci` again: no extra room on the
// disk, no minutes. Only when there is none does `npm ci` run.

const lockOf = (version: string) =>
  JSON.stringify({
    lockfileVersion: 3,
    packages: {
      "": { name: "shop" },
      "node_modules/left-pad": { version },
    },
  });

// What npm leaves in node_modules once it is done.
function install(folder: string, version: string, marker = "installed") {
  mkdirSync(join(folder, "node_modules", "left-pad"), { recursive: true });
  writeFileSync(join(folder, "node_modules", "left-pad", "index.js"), marker);
  writeFileSync(
    join(folder, "node_modules", ".package-lock.json"),
    JSON.stringify({
      packages: { "node_modules/left-pad": { version } },
    }),
  );
}

// A project (its own folder, installed from lock file 1.0.0) and a copy of it.
function setup(options: { installed?: boolean; lock?: string } = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "clone-")));
  const project = join(base, "shop");
  mkdirSync(project);
  writeFileSync(join(project, "package.json"), "{}\n");
  writeFileSync(join(project, "package-lock.json"), lockOf("1.0.0"));
  writeFileSync(join(project, ".gitignore"), "node_modules\n");
  inGit(project);
  if (options.installed ?? true) install(project, "1.0.0", "the project's");
  const copy = join(base, "shop-factory-copies", "build");
  mkdirSync(join(base, "shop-factory-copies"));
  git(project, "worktree", "add", "--quiet", "-b", "card", copy, "main");
  if (options.lock)
    writeFileSync(join(copy, "package-lock.json"), options.lock);
  return { base, project, copy };
}

const calls = () => {
  const ran: string[] = [];
  const shell: Shell = (cwd, command) => {
    ran.push(command);
    if (command === "npm ci") install(cwd, "1.0.0", "npm's");
    return Promise.resolve({ ok: true, output: "" });
  };
  return { ran, shell };
};

// Copies the folder whole, as the real clone does (copy-on-write).
const tools = (more: InstallTools = {}): InstallTools => ({
  clone: (from, to) => {
    cpSync(from, to, { recursive: true, verbatimSymlinks: true });
    return Promise.resolve();
  },
  ...more,
});

test("a copy with the project's lock file takes the project's packages and runs no npm ci", async () => {
  const { project, copy } = setup();
  const { ran, shell } = calls();

  const done = await installIfStale(copy, copy, shell, false, tools());

  assert.equal(done.ok, true);
  assert.deepEqual(ran, []);
  assert.equal(
    readFileSync(join(copy, "node_modules", "left-pad", "index.js"), "utf8"),
    "the project's",
  );
  // It counts as installed: asked again, nothing happens.
  await installIfStale(copy, copy, shell, false, tools());
  assert.deepEqual(ran, []);
  // A package file edited in the copy is not edited in the project.
  writeFileSync(join(copy, "node_modules", "left-pad", "index.js"), "edited");
  assert.equal(
    readFileSync(join(project, "node_modules", "left-pad", "index.js"), "utf8"),
    "the project's",
  );
});

test("packages that hold packages of their own arrive whole", async () => {
  // ajv-formats keeps its own ajv in node_modules/ajv-formats/node_modules.
  const { project, copy } = setup();
  const own = join(project, "node_modules", "left-pad", "node_modules", "dep");
  mkdirSync(own, { recursive: true });
  writeFileSync(join(own, "index.js"), "its own");
  const { ran, shell } = calls();

  await installIfStale(copy, copy, shell, false, tools());

  assert.deepEqual(ran, []);
  assert.equal(
    readFileSync(
      join(copy, "node_modules", "left-pad", "node_modules", "dep", "index.js"),
      "utf8",
    ),
    "its own",
  );
});

test("a card that changes the lock file installs its own packages and leaves the others be", async () => {
  const { project, copy } = setup({ lock: lockOf("2.0.0") });
  const { ran, shell } = calls();

  await installIfStale(copy, copy, shell, false, tools());

  assert.deepEqual(ran, ["npm ci"]);
  assert.equal(
    readFileSync(join(project, "node_modules", "left-pad", "index.js"), "utf8"),
    "the project's",
  );
});

test("the project's packages are known by what is really installed, not by the folder being there", async () => {
  // The folder has the lock file but packages from an older lock file.
  const { project, copy } = setup();
  install(project, "0.9.0");
  const { ran, shell } = calls();
  await installIfStale(copy, copy, shell, false, tools());
  assert.deepEqual(ran, ["npm ci"]);

  // No packages in it at all.
  const empty = setup({ installed: false });
  const second = calls();
  await installIfStale(empty.copy, empty.copy, second.shell, false, tools());
  assert.deepEqual(second.ran, ["npm ci"]);
});

test("where the disk cannot clone, the packages are installed as before, leaving nothing half made", async () => {
  const { copy } = setup();
  const { ran, shell } = calls();
  await installIfStale(
    copy,
    copy,
    shell,
    false,
    tools({ clone: () => Promise.reject(new Error("no clones here")) }),
  );
  assert.deepEqual(ran, ["npm ci"]);
  assert.equal(existsSync(join(copy, ".kobble-cloning")), false);
});

test("packages half copied are never git's business: not work to save, and nothing for git clean to trip over", async () => {
  const { copy } = setup();
  const { shell } = calls();
  let seen = "";
  await installIfStale(
    copy,
    copy,
    shell,
    false,
    tools({
      clone: (from, to) => {
        cpSync(from, to, { recursive: true });
        seen = git(copy, "status", "--porcelain", "--untracked-files=all");
        git(copy, "clean", "--quiet", "-fd");
        assert.equal(existsSync(join(to, "left-pad", "index.js")), true);
        return Promise.resolve();
      },
    }),
  );
  assert.equal(seen, "");
  assert.equal(existsSync(join(copy, "node_modules", "left-pad")), true);
});

test("a check that found a command missing installs afresh, never by a clone", async () => {
  const { copy } = setup();
  const { ran, shell } = calls();
  await installIfStale(copy, copy, shell, true, tools());
  assert.deepEqual(ran, ["npm ci"]);
});

test("a build made for the donor's code is not carried over: the copy builds its own", async () => {
  const { project, copy } = setup();
  mkdirSync(join(project, "node_modules", ".factory-prepared"));
  writeFileSync(join(project, "node_modules", ".factory-prepared", "top"), "t");
  const { shell } = calls();
  await installIfStale(copy, copy, shell, false, tools());
  assert.equal(
    existsSync(join(copy, "node_modules", ".factory-prepared")),
    false,
  );
});

test("a lock file of its own per product, and workspaces under one at the top, are both cloned", async () => {
  const { project, copy } = setup();
  // A product with its own lock file, and a workspace package's own packages.
  for (const where of [project, copy]) {
    mkdirSync(join(where, "apps", "web"), { recursive: true });
    writeFileSync(
      join(where, "apps", "web", "package-lock.json"),
      lockOf("3.0.0"),
    );
  }
  install(join(project, "apps", "web"), "3.0.0", "web's");
  mkdirSync(join(project, "packages", "a", "node_modules", "dep"), {
    recursive: true,
  });
  writeFileSync(
    join(project, "packages", "a", "node_modules", "dep", "i.js"),
    "a's",
  );
  const { ran, shell } = calls();

  await installIfStale(copy, join(copy, "apps", "web"), shell, false, tools());
  assert.equal(
    readFileSync(
      join(copy, "apps", "web", "node_modules", "left-pad", "index.js"),
      "utf8",
    ),
    "web's",
  );
  assert.equal(existsSync(join(copy, "node_modules")), false);

  await installIfStale(copy, copy, shell, false, tools());
  assert.equal(
    readFileSync(
      join(copy, "packages", "a", "node_modules", "dep", "i.js"),
      "utf8",
    ),
    "a's",
  );
  // The product's own packages are the other lock file's: not touched here.
  assert.equal(
    readFileSync(
      join(copy, "apps", "web", "node_modules", "left-pad", "index.js"),
      "utf8",
    ),
    "web's",
  );
  assert.deepEqual(ran, []);
});

test("packages lent over a node_modules that is a link replace the link, not what it points to", async () => {
  const { project, copy } = setup();
  const { ran, shell } = calls();
  symlinkSync(join(project, "node_modules"), join(copy, "node_modules"));

  await installIfStale(copy, copy, shell, false, tools());
  assert.equal(lstatSync(join(copy, "node_modules")).isSymbolicLink(), false);
  assert.equal(
    readFileSync(join(copy, "node_modules", "left-pad", "index.js"), "utf8"),
    "the project's",
  );
  assert.equal(
    readFileSync(join(project, "node_modules", "left-pad", "index.js"), "utf8"),
    "the project's",
  );
  assert.deepEqual(ran, []);
});

// Leaves a folder beside the clone that cannot be removed, as when something
// still writes in it ("Directory not empty").
function stuck(passing: string): string {
  const folder = join(dirname(passing), "stuck");
  mkdirSync(folder);
  writeFileSync(join(folder, "file"), "");
  chmodSync(folder, 0o500);
  return folder;
}

for (const [when, clones, ran] of [
  ["after the packages arrived", true, []],
  ["after a clone that failed", false, ["npm ci"]],
] as const)
  test(`a passing folder that cannot be removed ${when} never stops the install`, async () => {
    const { copy } = setup();
    const npm = calls();
    let left = "";
    const clone = (from: string, to: string) => {
      cpSync(from, to, { recursive: true });
      left = stuck(to);
      return clones ? Promise.resolve() : Promise.reject(new Error("half"));
    };

    const done = await installIfStale(
      copy,
      copy,
      npm.shell,
      false,
      tools({ clone }),
    );
    chmodSync(left, 0o700);

    assert.equal(done.ok, true);
    assert.deepEqual(npm.ran, ran);
    assert.equal(
      readFileSync(join(copy, "node_modules", "left-pad", "index.js"), "utf8"),
      clones ? "the project's" : "npm's",
    );
  });

test("borrowed packages that cannot be put in place are installed the normal way", async () => {
  const { project, copy } = setup();
  mkdirSync(join(project, "packages", "a", "node_modules", "dep"), {
    recursive: true,
  });
  const { ran, shell } = calls();
  // The second folder of packages is gone when it should take its place.
  let cloned = 0;
  const clone = (from: string, to: string) => {
    if (cloned++ === 0) cpSync(from, to, { recursive: true });
    return Promise.resolve();
  };

  const done = await installIfStale(copy, copy, shell, false, tools({ clone }));

  assert.equal(done.ok, true);
  assert.deepEqual(ran, ["npm ci"]);
  assert.equal(
    readFileSync(join(copy, "node_modules", "left-pad", "index.js"), "utf8"),
    "npm's",
  );
  assert.equal(existsSync(join(copy, ".kobble-cloning")), false);
});

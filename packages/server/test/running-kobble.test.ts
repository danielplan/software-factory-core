import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { CORE_VERSION } from "@software-factory/core";

import {
  isKobbleSource,
  kobbleAround,
  runsAnOldKobble,
  unreleasedChanges,
} from "../src/updates/running-kobble.ts";

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

// A project with Kobble installed at a version, and the folder where the
// server's code is inside it.
function installed(version: string): string {
  const project = mkdtempSync(join(tmpdir(), "running-kobble-"));
  made.push(project);
  const kobble = join(project, "node_modules", "software-factory");
  const code = join(
    kobble,
    "node_modules",
    "@software-factory",
    "server",
    "src",
    "updates",
  );
  mkdirSync(code, { recursive: true });
  writeFileSync(
    join(kobble, "package.json"),
    JSON.stringify({ name: "software-factory", version }),
  );
  writeFileSync(
    join(kobble, "node_modules", "@software-factory", "server", "package.json"),
    JSON.stringify({ name: "@software-factory/server", version: "0.1.0" }),
  );
  return code;
}

test("the Kobble on disk around the server's code is read from its package", () => {
  assert.equal(kobbleAround(installed("9.9.9")), "9.9.9");
});

test("a factory whose Kobble on disk changed under it runs an old Kobble", () => {
  assert.equal(runsAnOldKobble(installed("9.9.9")), true);
  assert.equal(runsAnOldKobble(installed(CORE_VERSION)), false);
});

test("run from Kobble's own repository there is no Kobble package around it", () => {
  assert.equal(kobbleAround(import.meta.dirname), null);
  assert.equal(runsAnOldKobble(), false);
});

function kobbleRepository(): string {
  const repository = mkdtempSync(join(tmpdir(), "kobble-repository-"));
  made.push(repository);
  writeFileSync(
    join(repository, "package.json"),
    JSON.stringify({ name: "software-factory-core" }),
  );
  return repository;
}

test("Kobble's own repository is told from a project by its package", () => {
  assert.equal(isKobbleSource(kobbleRepository()), true);
  assert.equal(isKobbleSource(installed("1.0.0")), false);
});

test("the unreleased changes are the pull requests merged since the running release", async () => {
  const repository = kobbleRepository();
  const asked: string[][] = [];
  const git = (answer: string) => (args: string[]) => {
    asked.push(args);
    return Promise.resolve(answer);
  };
  assert.equal(await unreleasedChanges(repository, "0.15.39", git("7\n")), 7);
  const first = asked.join(" ");
  assert.match(first, /--first-parent/);
  assert.match(first, /--merges/);
  assert.match(first, /refs\/tags\/v0\.15\.39\.\.HEAD$/);
  assert.equal(await unreleasedChanges(repository, "0.15.39", git("0\n")), 0);
  // The tag is not there, or git says nothing sensible: nothing to say.
  const lost = () => Promise.reject(new Error("unknown revision"));
  assert.equal(await unreleasedChanges(repository, "9.9.9", lost), 0);
  assert.equal(await unreleasedChanges(repository, "0.15.39", git("?")), 0);
  // A project is never counted.
  assert.equal(await unreleasedChanges(installed("1.0.0"), "1", git("3")), 0);
});

test("the count is real git: merges after the release's tag, none before", async () => {
  const repository = kobbleRepository();
  const git = (...args: string[]) =>
    execFileSync("/usr/bin/git", ["-C", repository, ...args], {
      stdio: "pipe",
    });
  git("init", "--quiet", "--initial-branch=main");
  git("config", "user.email", "a@b.c");
  git("config", "user.name", "A");
  git("add", ".");
  git("commit", "--quiet", "-m", "start");
  git("tag", "v1.2.3");
  assert.equal(await unreleasedChanges(repository, "1.2.3"), 0);
  for (const name of ["one", "two"]) {
    git("switch", "--quiet", "-c", name);
    writeFileSync(join(repository, name), name);
    git("add", ".");
    git("commit", "--quiet", "-m", name);
    git("switch", "--quiet", "main");
    git(
      "merge",
      "--quiet",
      "--no-ff",
      "-m",
      `Merge pull request ${name}`,
      name,
    );
  }
  assert.equal(await unreleasedChanges(repository, "1.2.3"), 2);
});

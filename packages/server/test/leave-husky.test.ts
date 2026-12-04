import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { createFactoryFolder, saveCompany } from "@software-factory/core";
import { GIT, templateFolder } from "@software-factory/knowledge-base";
import { templatesFolder } from "@software-factory/skills";

import { editedProjectFiles, TEAM_HOOKS } from "../src/project-files.ts";
import { companyOf } from "../src/upgrade/migrations.ts";
import { upgradeFactory } from "../src/upgrade/upgrade.ts";

// One hook system, lefthook (decision 0033): an upgrade takes husky out of
// a project and its products, and the team's own husky hooks go on running
// from factory/hooks.yml.

const templates = {
  knowledgeBase: templateFolder,
  agents: join(templatesFolder, "AGENTS.md"),
};
const lefthook = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "node_modules",
  ".bin",
  "lefthook",
);
const write = (file: string, text: string) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const writeJson = (file: string, data: unknown) => {
  write(file, `${JSON.stringify(data, null, 2)}\n`);
};
type PackageJson = {
  scripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
  husky?: unknown;
};
const packageOf = (folder: string) =>
  JSON.parse(readFileSync(join(folder, "package.json"), "utf8")) as PackageJson;

// A factory from before 0.14.1 in git, with husky at its top and in a
// product's folder, and git's hooks pointed at husky's.
function projectWithHusky() {
  const project = mkdtempSync(join(tmpdir(), "husky-"));
  execFileSync(GIT, ["init", "-q"], { cwd: project });
  const root = join(project, "factory");
  createFactoryFolder(root, { name: "Boats" }, templates);
  saveCompany(root, { ...companyOf(root), core: "0.14.0" });
  writeJson(join(project, "package.json"), {
    name: "boats",
    private: true,
    scripts: { prepare: "husky", lint: "eslint ." },
    devDependencies: { husky: "^9.1.7", eslint: "9.0.0" },
  });
  write(
    join(project, ".husky", "pre-commit"),
    '#!/usr/bin/env sh\n. "$(dirname -- "$0")/_/husky.sh"\n\nnpx lint-staged\nnpm run verify\n',
  );
  write(join(project, ".husky", "commit-msg"), "npx commitlint --edit $1\n");
  write(join(project, ".husky", "_", "h"), "# husky's own\n");
  write(join(project, ".husky", "_", "pre-commit"), '. "${0%/*}/h"\n');
  writeJson(join(project, "web", "package.json"), {
    name: "web",
    scripts: { prepare: "cd .. && husky web/.husky && node setup.mjs" },
    devDependencies: { husky: "^9.1.7", vite: "7.0.0" },
  });
  write(join(project, "web", ".husky", "pre-push"), "cd web\nnpm run e2e\n");
  execFileSync(GIT, ["config", "core.hooksPath", ".husky/_"], {
    cwd: project,
  });
  return { project, root };
}

test("an upgrade takes husky out and carries the team's own hooks into factory/hooks.yml", async () => {
  const { project, root } = projectWithHusky();
  assert.equal(editedProjectFiles(project).length > 0, true);
  assert.match(editedProjectFiles(project).join("\n"), /web: husky is still/);

  const upgraded = await upgradeFactory({
    project,
    root,
    kits: [],
    extensions: [],
  });

  // No husky anywhere.
  assert.ok(!existsSync(join(project, ".husky")));
  assert.ok(!existsSync(join(project, "web", ".husky")));
  const top = packageOf(project);
  assert.equal(top.devDependencies?.husky, undefined);
  assert.equal(top.devDependencies?.eslint, "9.0.0");
  assert.equal(top.scripts?.lint, "eslint .");
  assert.match(top.scripts.prepare ?? "", /lefthook install/);
  const web = packageOf(join(project, "web"));
  assert.equal(web.devDependencies?.husky, undefined);
  assert.equal(web.devDependencies?.vite, "7.0.0");
  assert.equal(web.scripts?.prepare, "node setup.mjs");
  const hooksPath = spawnSync(GIT, ["config", "--get", "core.hooksPath"], {
    cwd: project,
  });
  assert.notEqual(hooksPath.status, 0);

  // The team's own commands go on, the ones the core runs do not twice.
  const team = readFileSync(join(project, TEAM_HOOKS), "utf8");
  assert.match(team, /npx lint-staged/);
  assert.match(team, /npx commitlint --edit \$1/);
  assert.match(team, /set -e\\ncd web\\nnpm run e2e/);
  assert.doesNotMatch(team, /npm run verify|husky\.sh/);
  const dump = execFileSync(lefthook, ["dump"], {
    cwd: project,
    encoding: "utf8",
  });
  for (const job of [
    "pre-commit (from husky)",
    "commit-msg (from husky)",
    "web pre-push (from husky)",
    "name: verify",
  ])
    assert.ok(dump.includes(job), job);
  const done = upgraded.done.join("\n");
  assert.match(done, /Removed husky from the project's top/);
  assert.match(done, /Removed husky from web/);
  assert.match(done, /Let go of git's core\.hooksPath/);
  assert.match(done, /Carried husky's hooks into factory\/hooks\.yml/);
  assert.ok(!upgraded.left.join("\n").includes('"prepare"'));
  assert.deepEqual(editedProjectFiles(project), []);

  // Done once: the next upgrade finds no husky and leaves the hooks alone.
  const again = await upgradeFactory({
    project,
    root,
    kits: [],
    extensions: [],
  });
  assert.doesNotMatch(again.done.join("\n"), /husky/);
  assert.equal(readFileSync(join(project, TEAM_HOOKS), "utf8"), team);
});

test("husky's hooks that clash with the team's own go in a file of their own, said", async () => {
  const { project, root } = projectWithHusky();
  write(
    join(project, TEAM_HOOKS),
    "pre-commit:\n  jobs:\n    - name: ours\n      run: npm run ours\n",
  );
  const upgraded = await upgradeFactory({
    project,
    root,
    kits: [],
    extensions: [],
  });
  const own = readFileSync(join(root, "hooks-from-husky.yml"), "utf8");
  assert.match(own, /npx lint-staged/);
  assert.match(
    upgraded.left.join("\n"),
    /husky's hooks \(.*\) are in factory\/hooks-from-husky\.yml/,
  );
  assert.doesNotMatch(
    readFileSync(join(project, TEAM_HOOKS), "utf8"),
    /lint-staged/,
  );
});

test("husky's old hooks key in package.json is carried over too", async () => {
  const project = mkdtempSync(join(tmpdir(), "husky-old-"));
  const root = join(project, "factory");
  createFactoryFolder(root, { name: "Boats" }, templates);
  writeJson(join(project, "package.json"), {
    name: "boats",
    husky: { hooks: { "pre-push": "npm test", "not-a-hook": "echo no" } },
    devDependencies: { husky: "4.3.8" },
  });
  await upgradeFactory({ project, root, kits: [], extensions: [] });
  assert.equal(packageOf(project).husky, undefined);
  const team = readFileSync(join(project, TEAM_HOOKS), "utf8");
  assert.match(
    team,
    /pre-push:\n {2}jobs:\n {4}- name: "pre-push \(from husky\)"\n {6}run: "npm test"/,
  );
  assert.doesNotMatch(team, /echo no/);
});

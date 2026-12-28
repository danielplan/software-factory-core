// A project with Kobble's own kind of hook before a push: the real lefthook
// running the real `software-factory verify --pushed` over one product, whose
// tests are Node's own. For the tests of an upgrade that meets a crash.

import { execFileSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { run, Workspace } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import type { SelfUpgradeSteps } from "../src/updates/self-upgrade.ts";

const BIN = resolve(import.meta.dirname, "../bin/software-factory.ts");
const LEFTHOOK = resolve(
  import.meta.dirname,
  "../../../node_modules/.bin/lefthook",
);
// A test run inside a test run would answer to the outer one.
const NODE_TEST = "env -u NODE_TEST_CONTEXT node --test --test-reporter=spec";

// A test file whose Node dies the first `times` times it runs, as in an
// abort; killed outright, so no run of the tests adds a crash to the
// computer's list of core dumps.
export function aborting(marker: string, times: number): string {
  return `const { appendFileSync, readFileSync } = require("node:fs");
appendFileSync(${JSON.stringify(marker)}, "x");
if (readFileSync(${JSON.stringify(marker)}, "utf8").length <= ${String(times)}) process.kill(process.pid, "SIGKILL");
require("node:test").test("waits", () => {});
`;
}

export type CrashProject = {
  // The test files of the product, by name.
  tests: (marker: (name: string) => string) => Record<string, string>;
  // More jobs of the team's own, as lines of lefthook.yml.
  jobs?: string;
  // What the upgrade itself writes into the product.
  writes?: Record<string, string>;
  // Lefthook without colours, which marks a failed job differently.
  plain?: boolean;
};

export function crashProject(options: CrashProject) {
  const { tests, jobs = "", writes, plain = false } = options;
  const root = mkdtempSync(join(tmpdir(), "upgrade-crash-"));
  const git = (cwd: string, ...args: string[]) =>
    execFileSync(GIT, args, { cwd, encoding: "utf8" });
  const origin = join(root, "origin.git");
  mkdirSync(origin);
  git(origin, "init", "--quiet", "--bare", "--initial-branch=main");
  const shop = join(root, "shop");
  const app = join(shop, "app");
  mkdirSync(join(shop, "factory"), { recursive: true });
  mkdirSync(join(app, "test"), { recursive: true });
  git(shop, "init", "--quiet", "--initial-branch=main");
  git(shop, "config", "user.email", "t@example.com");
  git(shop, "config", "user.name", "T");
  const put = (file: string, text: string) => {
    writeFileSync(join(shop, file), text);
  };
  put(
    "factory/factory.json",
    JSON.stringify({ name: "Shop", products: ["app"] }),
  );
  put(
    "app/product.json",
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "web",
      commands: {
        verify: `${NODE_TEST} test/*.test.js`,
        testFile: `${NODE_TEST} {file}`,
      },
    }),
  );
  const marker = (name: string) => join(root, `${name}.runs`);
  for (const [name, text] of Object.entries(tests(marker)))
    put(`app/test/${name}`, text);
  put(
    "lefthook.yml",
    `pre-push:
  jobs:
    - name: verify
      run: ${process.execPath} --experimental-strip-types --disable-warning=ExperimentalWarning ${BIN} verify --pushed
      use_stdin: true
${jobs}`,
  );
  git(shop, "add", ".");
  git(shop, "commit", "--quiet", "-m", "Start");
  git(shop, "remote", "add", "origin", origin);
  git(shop, "push", "--quiet", "origin", "main");
  const hook = join(shop, ".git", "hooks", "pre-push");
  // The same output whatever the run of these tests was told about colours.
  const colours = plain ? "export NO_COLOR=1" : "unset NO_COLOR CLICOLOR";
  writeFileSync(
    hook,
    `#!/bin/sh\n${colours}\nexec '${LEFTHOOK}' run pre-push "$@"\n`,
  );
  chmodSync(hook, 0o755);

  const opened: string[] = [];
  const upgraded = writes ?? { "version.txt": "0.12.0\n" };
  const steps: SelfUpgradeSteps = {
    project: "shop",
    find: () => Promise.resolve(null),
    open: ({ branch }) => {
      opened.push(branch);
      return Promise.resolve({
        number: 7,
        url: "u",
        state: "OPEN",
        draft: false,
      });
    },
    baseBranch: () => Promise.resolve("main"),
    copy: async (branch) => {
      const copy = new Workspace(
        { source: shop, workspaces: join(root, "copies"), baseBranch: "main" },
        "kobble-upgrade",
      );
      await copy.prepareSharedBranch(branch);
      return copy.path;
    },
    installed: () => "0.12.0",
    run: (folder, command, args) => {
      if (command === "git") return run("git", args, { cwd: folder });
      // The upgrade's own changes, made where `software-factory upgrade` runs.
      if (command === "npx")
        for (const [file, text] of Object.entries(upgraded))
          writeFileSync(join(folder, "app", file), text);
      return Promise.resolve("");
    },
  };
  const pushed = () =>
    git(origin, "branch", "--list", "kobble/upgrade-0.12.0").trim() !== "";
  const runs = (name: string) => marker(name);
  return { root, shop, steps, opened, pushed, runs };
}

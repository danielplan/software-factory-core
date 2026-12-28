import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { topCommand } from "../src/top-commands.ts";
import { verifyLong } from "../src/verify-long.ts";
import { verifyNear } from "../src/verify-near.ts";
import { factoryWithProducts } from "./products-stage.ts";

// `software-factory verify --near` and `--long`: what a card's builder runs.

// The ESLint a project has.
function installed(project: string, version: string) {
  const folder = join(project, "node_modules", "eslint");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "package.json"), JSON.stringify({ version }));
}

async function branched() {
  const { project, app } = factoryWithProducts();
  const write = (path: string, text: string) => {
    writeFileSync(join(project, path), text);
  };
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ scripts: { typecheck: "tsc", lint: "eslint ." } }),
  );
  const file = join(app, "product.json");
  const product = JSON.parse(readFileSync(file, "utf8")) as {
    commands: object;
  };
  writeFileSync(
    file,
    JSON.stringify({
      ...product,
      commands: { ...product.commands, testFile: "run {file}" },
    }),
  );
  mkdirSync(join(app, "e2e"));
  installed(project, "9.1.0");
  write("app/price.ts", "export const price = 1;\n");
  write("app/price.test.ts", `import "./price.ts";\n`);
  write("app/e2e/price.spec.ts", `import "../price.ts";\n`);
  write("app/other.test.ts", "export {};\n");
  const git = (...args: string[]) =>
    run("git", [
      "-C",
      project,
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@t",
      ...args,
    ]);
  write(".gitignore", "node_modules\n");
  await run("git", ["init", "--quiet", "-b", "main", project]);
  await git("add", ".");
  await git("commit", "--quiet", "-m", "start");
  await git("update-ref", "refs/remotes/origin/main", "HEAD");
  return { project, app, write };
}

function near(project: string, named: string[] = [], passes = true) {
  const ran: string[] = [];
  const lines: string[] = [];
  const code = verifyNear(
    project,
    named,
    (line) => lines.push(line),
    (command) => {
      ran.push(command);
      return passes;
    },
  );
  return { code, ran, said: lines.join("\n") };
}

test("--near runs the tests that import what changed, with types and lint", async () => {
  const { project, app, write } = await branched();
  write("app/price.ts", "export const price = 2;\n");
  const found = near(project);
  assert.equal(found.code, 0);
  assert.deepEqual(found.ran, [
    `run "${join(app, "price.test.ts")}"`,
    "npm run typecheck",
    `npx --no-install eslint --no-warn-ignored "${join(app, "price.ts")}"`,
  ]);
  assert.equal(near(project, [], false).code, 1);
});

test("--near lints and formats only the changed files, where it knows how", async () => {
  const { project, app, write } = await branched();
  const scripts = (own: Record<string, string>) => {
    writeFileSync(join(app, "package.json"), JSON.stringify({ scripts: own }));
  };
  write("app/price.ts", "export const price = 2;\n");
  scripts({
    lint: "eslint . --max-warnings=0 && depcruise src",
    "format:check": "prettier --check src *.json",
  });
  // Those now: the package.json itself is one.
  const files = `"${join(app, "package.json")}" "${join(app, "price.ts")}"`;
  assert.deepEqual(near(project).ran.slice(1), [
    `npx --no-install eslint --no-warn-ignored --max-warnings=0 ${files}`,
    `npx --no-install prettier --check --ignore-unknown ${files}`,
  ]);
  scripts({ lint: "node lint.mjs", "lint:files": "eslint" });
  assert.deepEqual(near(project).ran.slice(1), [
    `npm run lint:files -- ${files}`,
  ]);
  scripts({ lint: "oxlint src" });
  assert.deepEqual(near(project).ran.slice(1), ["npm run lint"]);
  scripts({ lint: "cross-env CI=1 eslint src" });
  assert.match(near(project).ran[1] ?? "", /eslint --no-warn-ignored "/);
  installed(project, "8.57.0");
  assert.deepEqual(near(project).ran.slice(1), ["npm run lint"]);
});

test("--near goes on when a changed file was moved away", async () => {
  const { project, app, write } = await branched();
  renameSync(join(app, "price.ts"), join(app, "cost.ts"));
  write("app/price.test.ts", `import "./cost.ts";\n`);
  await run("git", ["-C", project, "add", "-A"]);
  const found = near(project);
  assert.equal(found.code, 0);
  assert.equal(found.ran[0], `run "${join(app, "price.test.ts")}"`);
});

test("--near runs what is named, and says when nothing imports the change", async () => {
  const { project, app, write } = await branched();
  write("app/notes.txt", "new\n");
  assert.match(near(project).said, /name the ones to run/);
  assert.equal(
    near(project, ["app/other.test.ts"]).ran[0],
    `run "${join(app, "other.test.ts")}"`,
  );
  assert.match(near(project, ["shared.test.ts"]).said, /run them yourself/);
});

test("without a testFile command, the package's own test script gets them", async () => {
  const { project, app } = await branched();
  const file = join(app, "product.json");
  const product = JSON.parse(readFileSync(file, "utf8")) as {
    commands: Record<string, string>;
  };
  delete product.commands.testFile;
  writeFileSync(file, JSON.stringify(product));
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ scripts: { test: "vitest run" } }),
  );
  assert.deepEqual(near(project, ["app/price.test.ts"]).ran, [
    `npm test -- "${join(app, "price.test.ts")}"`,
  ]);
  // Several commands in one script: the files would reach only the last.
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({ scripts: { test: "vitest run && node more.mjs" } }),
  );
  assert.deepEqual(near(project, ["app/price.test.ts"]).ran, [
    `npx --no-install vitest run "${join(app, "price.test.ts")}"`,
  ]);
});

test("--long runs the checks apart, and the same command again gives the result", async () => {
  const { project } = await branched();
  const script = join(project, "checks.mjs");
  writeFileSync(
    script,
    `import { existsSync, writeFileSync } from "node:fs";
const wait = () => existsSync("go")
  ? (console.log("all checks said"), writeFileSync(process.env.SOFTWARE_FACTORY_LONG_RESULT, "1"))
  : setTimeout(wait, 10);
wait();
`,
  );
  const lines: string[] = [];
  const long = (waitMs: number) =>
    verifyLong(project, [], (line) => lines.push(line), {
      waitMs,
      pollMs: 10,
      command: [process.execPath, script],
    });
  assert.equal(await long(50), 3);
  assert.match(lines.join("\n"), /Still running/);
  writeFileSync(join(project, "go"), "");
  assert.equal(await long(60_000), 1);
  assert.match(lines.join("\n"), /all checks said/);
  assert.equal(
    existsSync(
      join(project, "factory", "scratch", "verify-long", "state.json"),
    ),
    false,
  );
});

test("the command takes --near", async () => {
  const { project } = await branched();
  const lines: string[] = [];
  const code = await topCommand(
    ["verify", "--near", "shared.test.ts"],
    project,
    (line) => lines.push(line),
  );
  assert.equal(code, 0);
  assert.match(lines.join("\n"), /run them yourself/);
});

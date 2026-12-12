import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { defineKit, run } from "@software-factory/core";

import { buildShared } from "../src/extensions/factory/builder/shared-builds.ts";

// After main is brought in, a shared package whose code changed is built
// again before the checks: the products that use it check against its
// build, and an old one fails them for nothing.

const kits = [
  defineKit({
    id: "pkg-kit",
    name: "Package kit",
    about: "A stand-in.",
    kind: "typescript-package",
    commands: { verify: "npm run build" },
  }),
  defineKit({
    id: "web-kit",
    name: "Web kit",
    about: "A stand-in.",
    kind: "web-app",
    commands: { verify: "npm test" },
  }),
];

test("a shared package is built before the checks, again only when its code changed", async () => {
  const copy = mkdtempSync(join(tmpdir(), "shared-"));
  const write = (path: string, text: string) => {
    mkdirSync(join(copy, path, ".."), { recursive: true });
    writeFileSync(join(copy, path), text);
  };
  write(
    "factory/factory.json",
    JSON.stringify({
      name: "Co",
      about: "A test.",
      tracker: "github",
      kits: ["pkg-kit", "web-kit"],
      extensions: [],
      products: ["shared", "app"],
    }),
  );
  write(
    "shared/product.json",
    JSON.stringify({
      id: "shared",
      name: "Shared",
      kind: "typescript-package",
    }),
  );
  write("shared/package.json", JSON.stringify({ scripts: { build: "tsc" } }));
  write("shared/index.ts", "export const a = 1;\n");
  write(
    "app/product.json",
    JSON.stringify({ id: "app", name: "App", kind: "web-app" }),
  );
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  await git("init", "-q", "-b", "main");
  await git("add", ".");
  await git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "start",
  );

  const ran: string[] = [];
  const shell = (cwd: string, command: string) => {
    ran.push(`${cwd.slice(copy.length + 1)}: ${command}`);
    return Promise.resolve({ ok: true, output: "" });
  };
  const available = { kits, extensions: [] };
  const build = () => buildShared(copy, available, shell, () => undefined);

  assert.equal(await build(), "");
  assert.deepEqual(ran, ["shared: npm run build"]);
  await build();
  assert.equal(ran.length, 1);

  // Main brought a change to the package in.
  write("shared/index.ts", "export const a = 2;\n");
  await git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qam",
    "main",
  );
  await build();
  assert.equal(ran.length, 2);

  // Its build fails: a red check, with what it said.
  const failing = await buildShared(
    copy,
    available,
    () => Promise.resolve({ ok: false, output: "error TS2305" }),
    () => undefined,
  );
  assert.equal(failing, ""); // built already from this code
  write("shared/index.ts", "export const a = 3;\n");
  const red = await buildShared(
    copy,
    available,
    () => Promise.resolve({ ok: false, output: "error TS2305" }),
    () => undefined,
  );
  assert.match(red, /### Shared: `npm run build` failed/);
  assert.match(red, /error TS2305/);
});

// A product says how its copy is made ready with `prepare` in its
// product.json; the build is remembered in the copy, so a copy made again
// (a fresh folder, packages installed afresh) is built even when the code is
// what an earlier copy was built from (#414: no built output at all).
async function copyWithShared(extra: object) {
  const copy = mkdtempSync(join(tmpdir(), "prepare-"));
  const write = (path: string, text: string) => {
    mkdirSync(join(copy, path, ".."), { recursive: true });
    writeFileSync(join(copy, path), text);
  };
  write(
    "factory/factory.json",
    JSON.stringify({
      name: "Co",
      about: "A test.",
      tracker: "github",
      kits: ["pkg-kit", "web-kit"],
      extensions: [],
      products: ["tools", "app"],
    }),
  );
  write(
    "tools/product.json",
    JSON.stringify({ id: "tools", name: "Tools", kind: "web-app", ...extra }),
  );
  write("tools/index.ts", "export const a = 1;\n");
  write(
    "app/product.json",
    JSON.stringify({ id: "app", name: "App", kind: "web-app" }),
  );
  const git = (...args: string[]) => run("git", ["-C", copy, ...args]);
  await git("init", "-q", "-b", "main");
  await git("add", ".");
  await git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "a");
  return { copy, write, git };
}

test("a product's own prepare command runs when its code changed, once for each sync", async () => {
  const { copy, write, git } = await copyWithShared({
    commands: { prepare: "npm run make-types" },
  });
  const ran: string[] = [];
  const shell = (cwd: string, command: string) => {
    ran.push(`${cwd.slice(copy.length + 1)}: ${command}`);
    return Promise.resolve({ ok: true, output: "" });
  };
  const available = { kits, extensions: [] };
  const prepare = () => buildShared(copy, available, shell, () => undefined);

  await prepare();
  assert.deepEqual(ran, ["tools: npm run make-types"]);
  await prepare(); // the checks' own call: nothing changed since
  assert.equal(ran.length, 1);

  write("tools/index.ts", "export const a = 2;\n");
  await git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qam", "b");
  await prepare();
  assert.equal(ran.length, 2);

  // Packages installed afresh (a copy made again): built again.
  rmSync(join(copy, "node_modules"), { recursive: true });
  await prepare();
  assert.equal(ran.length, 3);
});

test("a copy made again is built even when an earlier copy had the same code", async () => {
  const ran: string[] = [];
  const shell = (cwd: string, command: string) => {
    ran.push(command);
    return Promise.resolve({ ok: true, output: "" });
  };
  const available = { kits, extensions: [] };
  const extra = { commands: { prepare: "npm run make-types" } };
  for (let times = 0; times < 2; times++) {
    const { copy } = await copyWithShared(extra);
    await buildShared(copy, available, shell, () => undefined);
  }
  assert.equal(ran.length, 2);
});

test("a product without a prepare command, and not a shared package, has nothing built", async () => {
  const { copy } = await copyWithShared({});
  const ran: string[] = [];
  await buildShared(
    copy,
    { kits, extensions: [] },
    (_cwd, command) => {
      ran.push(command);
      return Promise.resolve({ ok: true, output: "" });
    },
    () => undefined,
  );
  assert.deepEqual(ran, []);
});

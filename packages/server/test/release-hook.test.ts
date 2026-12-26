import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import {
  type AfterRelease,
  ReleaseHook,
} from "../src/extensions/releases/release-hook.ts";
import { waitTime } from "./waiting.ts";

// The project's release.after hook (factory.json): once a release is made,
// it runs in a clean copy of the code at the release's tag, told the
// version, and the page hears how it went. The release stays made either
// way; a failed hook says why and can run again.

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

// A project with its origin, the release tag v1.2.0 on origin only, and
// the hook its factory.json declares at that tag.
function project(hook: string) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "release-hook-")));
  made.push(root);
  const git = (cwd: string, ...args: string[]) =>
    execFileSync(GIT, args, { cwd, encoding: "utf8" });
  const origin = join(root, "origin.git");
  mkdirSync(origin);
  git(origin, "init", "--quiet", "--bare", "--initial-branch=main");
  const shop = join(root, "shop");
  mkdirSync(join(shop, "factory"), { recursive: true });
  git(shop, "init", "--quiet", "--initial-branch=main");
  git(shop, "config", "user.email", "t@example.com");
  git(shop, "config", "user.name", "T");
  const write = (release: object) => {
    writeFileSync(
      join(shop, "factory", "factory.json"),
      JSON.stringify({ name: "Shop", release }),
    );
    git(shop, "add", ".");
    git(shop, "commit", "--quiet", "-m", "Code");
  };
  write({ after: hook });
  writeFileSync(join(shop, "VERSION"), "the released code\n");
  git(shop, "add", ".");
  git(shop, "commit", "--quiet", "-m", "Released");
  git(shop, "remote", "add", "origin", origin);
  git(shop, "push", "--quiet", "origin", "main");
  // The release is made where the code lives: the tag is on origin.
  git(shop, "push", "--quiet", "origin", "HEAD:refs/tags/v1.2.0");
  // Unfinished work in the owner's checkout plays no part.
  writeFileSync(join(shop, "VERSION"), "not released\n");
  return { root, shop };
}

async function until(
  hook: ReleaseHook,
  state: AfterRelease["state"],
): Promise<AfterRelease> {
  for (const inTime = waitTime(); inTime();) {
    const now = hook.shown();
    if (now?.state === state) return now;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`never ${state}: ${JSON.stringify(hook.shown())}`);
}

test("the release.after hook runs at the release's tag, in a copy of its own, told the version", async () => {
  const out = join(
    realpathSync(tmpdir()),
    `release-hook-out-${String(process.pid)}`,
  );
  made.push(out);
  const { root, shop } = project(
    `node -e "require('fs').writeFileSync('${out}', process.env.FACTORY_VERSION + ' ' + process.env.FACTORY_TAG + ' ' + require('fs').readFileSync('VERSION', 'utf8'))" && echo published`,
  );
  const changed: string[] = [];
  const hook = new ReleaseHook({
    project: shop,
    changed: (what) => changed.push(what),
  });
  assert.equal(hook.declared(), true);
  assert.equal(hook.start("1.2.0"), true);
  // Not twice while it runs.
  assert.equal(hook.start("1.2.0"), false);
  const done = await until(hook, "done");
  assert.equal(done.said, "published");
  assert.equal(readFileSync(out, "utf8"), "1.2.0 v1.2.0 the released code\n");
  assert.equal(existsSync(join(root, "shop-factory-copies", "release")), false);
  assert.ok(changed.length >= 2);
});

test("a failing release.after hook says why, and runs again", async () => {
  const { shop } = project(
    `node -e "console.log('no token'); process.exit(2)"`,
  );
  const hook = new ReleaseHook({ project: shop, changed: () => undefined });
  hook.start("1.2.0");
  const failed = await until(hook, "failed");
  assert.match(failed.said ?? "", /failed \(exit 2\):\nno token/);
  assert.equal(hook.start("1.2.0"), true);
  await until(hook, "failed");
});

test("a project without the hook runs nothing", () => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "release-hook-none-")));
  made.push(root);
  mkdirSync(join(root, "factory"));
  writeFileSync(join(root, "factory", "factory.json"), '{"name":"Shop"}');
  const hook = new ReleaseHook({ project: root, changed: () => undefined });
  assert.equal(hook.declared(), false);
  assert.equal(hook.start("1.0.0"), false);
  assert.equal(hook.shown(), null);
});

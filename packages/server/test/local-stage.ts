// A factory with no service at all, tried out: a project in git, its home
// repository and the add-on's host.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { KobbleStore } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { saveBoard } from "../src/connect/board-file.ts";
import { localAddOn } from "../src/extensions/local/index.ts";
import type { Route } from "../src/http.ts";
import type { Host } from "../src/plugs/extension.ts";

export function git(cwd: string, ...args: string[]): string {
  const ran = spawnSync(GIT, args, { cwd, encoding: "utf8" });
  assert.equal(ran.status, 0, ran.stderr);
  return ran.stdout.trim();
}

// A project in git on main, with a factory folder that tracks work here.
export function project(): { folder: string; factory: string } {
  const folder = join(mkdtempSync(join(tmpdir(), "local-")), "shop");
  const factory = join(folder, "factory");
  mkdirSync(factory, { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({ name: "Acme", tracker: "local" }),
  );
  writeFileSync(join(folder, "notes.md"), "one\n");
  git(folder, "init", "-q", "--initial-branch=main");
  git(folder, "config", "user.email", "o@acme.test");
  git(folder, "config", "user.name", "Owner");
  git(folder, "add", ".");
  git(folder, "commit", "-q", "-m", "Start");
  return { folder, factory };
}

// A copy of the project on the card's branch with one change, pushed to
// the home, as the builder does.
export function build(
  folder: string,
  branch: string,
  file: string,
  text: string,
) {
  const copy = `${folder}-copy-${branch.replace(/\W/g, "-")}`;
  git(folder, "worktree", "add", "-q", "-b", branch, copy, "origin/main");
  writeFileSync(join(copy, file), text);
  git(copy, "add", ".");
  git(copy, "commit", "-q", "-m", `Work on ${file}`);
  git(copy, "push", "-q", "origin", `HEAD:refs/heads/${branch}`);
  return copy;
}

export function hostOf(folder: string, factory: string) {
  const told: { entry: unknown; changed: number } = { entry: null, changed: 0 };
  const host = {
    project: folder,
    factory,
    store: () => new KobbleStore(factory),
    connect: (entry: { label: string }) => {
      told.entry = entry;
      saveBoard(factory, { local: entry as never });
    },
    stateChanged: () => {
      told.changed += 1;
    },
  } as unknown as Host;
  const served = localAddOn().serve?.(host);
  const routes = served?.routes ?? {};
  const call = (key: string, body: unknown = {}, query = "") => {
    const route: Route | undefined = routes[key];
    assert.ok(route, key);
    return route(body, new URL(`http://kobble.test/x${query}`));
  };
  return { told, call };
}

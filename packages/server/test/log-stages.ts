// What log-events.test.ts stages to make some of its events happen.

import { holdFirst } from "@software-factory/core";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setImmediate } from "node:timers/promises";

import type { RunOptions } from "@software-factory/core";

import {
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { pretendDocker } from "./pretend-docker.ts";
import type { Cards } from "../src/cards/cards.ts";
import { sayingWhenHeld } from "../src/extensions/factory/builder/goes-first.ts";
import { TestDatabases } from "../src/extensions/factory/builder/test-database.ts";
import { toBuild } from "../src/cards/readiness.ts";
import { MergeQueue } from "../src/extensions/factory/builder/merge-queue.ts";
import { OpenLinesQueue } from "../src/extensions/factory/builder/open-lines-queue.ts";
import { pageMark } from "../src/extensions/factory/builder/review-note.ts";
import { openLinesRoutes } from "../src/extensions/factory/open-lines-routes.ts";
import { ReleaseHook } from "../src/extensions/releases/release-hook.ts";
import { limitedBrowser } from "../src/kobble/browser-limit.ts";
import type { Page } from "../src/page-view.ts";
import { call } from "./mcp-call.ts";

const done = () => Promise.resolve();

// A card held as Kobble's, with nothing sent.
export function heldCard(project: string) {
  return toBuild({ comment: done, move: done } as unknown as Cards, 7, {
    kobble: {
      title: "A check fails when it should pass",
      what: "A check failed.",
      expected: "It passes.",
      sent: null,
      unsent: "off",
      project,
    },
  });
}

export function gitFor() {
  let merged = 0;
  return (args: string[]) => {
    const line = args.join(" ");
    let log: string[] = [];
    if (line.startsWith("rev-list --count --first-parent"))
      log = [merged === 0 ? "2" : "0"];
    else if (line.startsWith("rev-list --count")) log = ["0"];
    else if (line.startsWith("branch")) log = ["main"];
    else if (line.startsWith("merge")) merged += 1;
    return Promise.resolve({ ok: true, log });
  };
}

export async function merges(run: () => Promise<Record<string, never>>) {
  const queue = new MergeQueue({
    file: undefined,
    run: (_job, on) => {
      on.phase("main");
      return run();
    },
    interrupt: () => {},
    onChange: () => {},
  });
  queue.add(3, true);
  await setImmediate();
}

// Run the checks on a card: asked, and a run that ends.
export async function checksRun() {
  const queue = new OpenLinesQueue({
    file: undefined,
    run: () => Promise.reject(new Error("the session broke")),
    canStart: () => true,
    interrupt: () => {},
    asked: () => {},
    done: () => {},
    onChange: () => {},
  });
  queue.add(3, ["One"]);
  await setImmediate();
}

// The owner's own result on a line only a person can try.
export async function ownerTried() {
  const line = { result: "untried", text: "One", body: "", person: true };
  const page = { title: null, intro: "", lines: [line], after: "" } as Page;
  const body = `x\n\n${pageMark({ page, word: "needs you" })}\n\n<!-- software-factory:review-ready -->`;
  const card = { stage: "review", comments: [{ body }] };
  const routes = openLinesRoutes(() => ({
    cards: {
      show: () => Promise.resolve(card),
      comment: done,
    } as unknown as Cards,
    openLines: {
      queue: {
        has: () => false,
        add: () => {},
        of: () => null,
        stop: () => {},
      },
      me: "me",
      computer: "This computer",
    },
    merging: () => false,
    take: done,
  }));
  await routes["POST /api/kobble/factory/open-lines/result"]?.(
    { number: 3, line: "One", works: true },
    new URL("https://x/"),
  );
}

// A release's hook, run in a folder under `home`.
export async function releaseHook(home: string) {
  const folder = join(home, "released");
  mkdirSync(folder, { recursive: true });
  writeFileSync(
    join(folder, "factory.json"),
    JSON.stringify({ name: "Co", hooks: { "release.after": "true" } }),
  );
  mkdirSync(join(folder, "factory"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "hooks.yml"),
    "release.after: 'true'\n",
  );
  const hook = new ReleaseHook({ project: folder, changed: () => {} });
  // The folder is no git repository, so the hook's copy cannot be made: it
  // runs, and says it failed.
  hook.declared = () => true;
  hook.start("1.0.0");
  while (hook.shown()?.state === "running") await setImmediate();
}

// A browser that never answers, restarted at its limit.
export async function browserRestarted() {
  let restarted = false;
  const browser = await limitedBrowser(async () => {
    const server = createServer(() => undefined);
    await new Promise<void>((done) => {
      server.listen(0, "127.0.0.1", done);
    });
    const { port } = server.address() as AddressInfo;
    const stop = () => {
      restarted = true;
      server.closeAllConnections();
      server.close();
    };
    return {
      url: `http://127.0.0.1:${String(port)}`,
      close: stop,
      kill: stop,
    };
  }, 100);
  try {
    await call(browser.url, "", {
      id: 1,
      method: "tools/call",
      params: { name: "browser_click" },
    });
    assert.ok(restarted);
  } finally {
    browser.close();
  }
}

// A file written while the checks run, once: they run again.
export async function codeChanged(writes: (options: RunOptions) => string) {
  const { copy } = await project();
  const kept = new Map<number, Kept>([
    [2, { title: "Greet", stage: "todo", body: "Say hello.", comments: [] }],
  ]);
  let written = false;
  const { work } = setUp(kept, pretendClaude(writes).claude, copy, [], 1, {
    shell: (cwd, command) => {
      if (command !== "npm test")
        return Promise.resolve({ ok: true, output: "" });
      if (!written) writeFileSync(join(cwd, "LATE.md"), "Late");
      written = true;
      return Promise.resolve({ ok: true, output: "" });
    },
  });
  work.switch("build", true, "by the test");
  await settled(work);
}

// A card's checks while a card is being merged, which goes first.
export async function heldBack() {
  const merge = holdFirst();
  try {
    await sayingWhenHeld({ card: 2, onActivity: () => undefined }, () =>
      Promise.resolve(),
    );
  } finally {
    merge();
  }
}

// A test database started for a step, and removed when it ends.
export async function testDatabase(home: string) {
  const given = new TestDatabases({
    copy: home,
    docker: pretendDocker().docker,
  });
  await given.start({ kind: "postgres", image: "postgres:17" });
  await given.close();
}

// A database asked for where none can be started.
export async function noDatabase() {
  await new TestDatabases({
    copy: tmpdir(),
    docker: pretendDocker({ installed: false }).docker,
  }).start({ kind: "postgres", image: "postgres:17" });
}

import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import { defineExtension } from "@software-factory/core";

import { addOnModules, KOBBLE_MODULES } from "../src/app/modules.ts";
import type { TrackerSetup } from "../src/connect/tracker-setup.ts";
import { githubCodeHost } from "../src/extensions/github/code-host.ts";
import type { Cli } from "../src/github-cli.ts";
import { type ExtensionModule, setupsOf } from "../src/plugs/extension.ts";

// The setup plug (a tracker add-on brings how the factory's first setup
// connects its board) and what the core reaches only through the code
// host: who is signed in, its issues, its live events and its links.

const quiet: Cli = {
  run: () => Promise.resolve({ code: 1, out: "", err: "not here" }),
  start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
};

test("the setup plug: each tracker add-on brings its own setup, the core names none", () => {
  const shipped = setupsOf([...KOBBLE_MODULES, ...addOnModules(quiet)]);
  assert.deepEqual(
    shipped.map((setup) => setup.id),
    ["github"],
  );
  const own: TrackerSetup = {
    id: "boards",
    facts: () => Promise.resolve("Boards here: one."),
    connect: () =>
      Promise.resolve({
        entry: {
          board: 1,
          label: "*",
          stages: {
            backlog: "",
            todo: "",
            doing: "",
            review: "",
            done: "",
          },
        },
        said: "Connected.",
      }),
  };
  const addOn: ExtensionModule = {
    extension: defineExtension({
      id: "boards",
      name: "Boards",
      about: "Work tracked on another site.",
      tracker: true,
    }),
    setup: own,
  };
  const all = setupsOf([...addOnModules(quiet), addOn]);
  assert.deepEqual(
    all.map((setup) => setup.id),
    ["github", "boards"],
  );
  assert.equal(all[1], own);
});

test("GitHub as the code host: its links, and who is signed in", async () => {
  const signedIn: Cli = {
    ...quiet,
    run: (args) =>
      Promise.resolve(
        args[1] === "user"
          ? { code: 0, out: "octo\n", err: "" }
          : { code: 1, out: "", err: "" },
      ),
  };
  const host = githubCodeHost(signedIn, "co/app");
  assert.equal(host.cloneUrl, "https://github.com/co/app.git");
  assert.equal(
    host.compareLink?.("0.1.0", "0.2.0"),
    "https://github.com/co/app/compare/v0.1.0...v0.2.0",
  );
  assert.equal(host.issues?.url, "https://github.com/co/app/issues");
  assert.equal(await host.signedIn?.(), "octo");
  assert.equal(await githubCodeHost(quiet, "co/app").signedIn?.(), null);
  assert.equal(await githubCodeHost(quiet, "co/app").issues?.search("x"), null);
});

test("GitHub's live events: only the signed ones count, and only for the board", async () => {
  const started: string[][] = [];
  const cli: Cli = {
    run: () => Promise.resolve({ code: 0, out: "User\n", err: "" }),
    start: (args) => {
      started.push(args);
      return { answer: () => undefined, done: new Promise<number>(() => {}) };
    },
  };
  const live = githubCodeHost(cli, "co/app").live?.({
    url: "http://localhost:1/code-host/events",
    onLive: () => undefined,
    onLost: () => undefined,
  });
  assert.ok(live);
  void live.start();
  await new Promise((done) => setTimeout(done, 5));
  const args = started[0] ?? [];
  assert.ok(args.includes("--url=http://localhost:1/code-host/events"));
  const secret = (args.find((a) => a.startsWith("--secret=")) ?? "").slice(9);
  const sign = (body: string) =>
    `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  const ours = JSON.stringify({ repository: { full_name: "co/app" } });
  const theirs = JSON.stringify({ repository: { full_name: "co/other" } });
  const event = (body: string, signature: string | undefined) =>
    live.take(
      {
        "x-github-event": "issues",
        ...(signature ? { "x-hub-signature-256": signature } : {}),
      },
      body,
    );
  assert.equal(event(ours, sign(ours)), true);
  assert.equal(event(theirs, sign(theirs)), false);
  assert.equal(event(ours, undefined), null);
  assert.equal(event(ours, sign(theirs)), null);
  assert.equal(event("not json", sign("not json")), false);
  assert.deepEqual(live.view(), { live: false, moves: false, problem: null });
  live.stop();
});

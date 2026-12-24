import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { Launcher } from "../src/index.ts";
import { FAKE, part } from "./fixtures/parts.ts";
import { freePort } from "./fixtures/waiting.ts";

// What a start that does not work says (#620): the program's own last lines,
// whether its port ever opened, and who holds a port it needs.

async function problemAfterStart(one: Part) {
  const root = mkdtempSync(join(tmpdir(), "start-problems-"));
  const launcher = new Launcher({ root, parts: [one] });
  try {
    await launcher.start(one.id);
    return launcher.state().find((view) => view.id === one.id)?.problem;
  } finally {
    await launcher.stopAll();
    launcher.close();
  }
}

test("a start that times out keeps what the program wrote and says its port never opened", async () => {
  const port = await freePort();
  const problem = await problemAfterStart(
    part({
      id: "silent",
      run: ["node", FAKE, "hang"],
      port: { fixed: port },
      health: "/",
      startSeconds: 2,
    }),
  );
  assert.ok(problem);
  assert.equal(problem.title, "silent did not answer within 2 seconds");
  assert.match(problem.text, new RegExp(`${String(port)} never opened`));
  assert.ok(problem.details.includes("still warming up"));
});

test("a start that times out with its port open says so, with the product's help", async () => {
  const port = await freePort();
  const problem = await problemAfterStart(
    part({
      id: "mute",
      run: ["node", FAKE, "listen", String(port)],
      port: { fixed: port },
      health: "/health",
      startSeconds: 2,
      help: { title: "Mute did not start", text: "Check its database." },
    }),
  );
  assert.ok(problem);
  assert.match(
    problem.text,
    new RegExp(`${String(port)} opened, but /health never answered`),
  );
  assert.match(problem.text, /Check its database\./);
});

test("an extra port held from another folder names the port and the folder", async () => {
  const [port, extra] = [await freePort(), await freePort()];
  const other = mkdtempSync(join(tmpdir(), "start-problems-other-"));
  const holder = new Launcher({
    root: other,
    parts: [
      part({
        id: "holder",
        run: ["node", FAKE, "serve", String(extra)],
        port: { fixed: extra },
        health: "/",
      }),
    ],
  });
  const root = mkdtempSync(join(tmpdir(), "start-problems-"));
  mkdirSync(join(root, "app"));
  try {
    await holder.start("holder");
    const launcher = new Launcher({
      root,
      parts: [
        part({
          id: "api",
          folder: "app",
          run: ["node", FAKE, "serve", String(port)],
          port: { fixed: port },
          extraPorts: { METRICS_PORT: extra },
        }),
      ],
    });
    await launcher.start("api");
    const problem = launcher.state().find((view) => view.id === "api")?.problem;
    launcher.close();
    assert.equal(
      problem?.title,
      `Address ${String(extra)} is used by a program from another folder`,
    );
    assert.match(problem.text, /runs in .*start-problems-other-/);
  } finally {
    await holder.stopAll();
    holder.close();
  }
});

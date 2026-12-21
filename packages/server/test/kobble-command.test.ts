import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { kobbleCommand } from "../src/owner/command.ts";
import {
  forgetRunning,
  keepRunning,
  RUNNING_FILE,
  runningPort,
} from "../src/owner/running.ts";
import { kobbleFactory } from "./kobble-factory.ts";

// software-factory kobble …: the owner's own assistant starts and reads an
// exploration in the running factory, through the page's buttons.

async function said(args: string[], from: string) {
  const lines: string[] = [];
  const code = await kobbleCommand(args, from, (line) => lines.push(line));
  return { code, said: lines.join("\n") };
}

test("the assistant starts an exploration, reads it back and says something to Doodle", async () => {
  const factory = await kobbleFactory();
  const port = new URL(factory.base).port;
  try {
    const started = await said(
      [
        "explore",
        "Bigger buttons",
        "--idea",
        "Buttons are hard to hit.",
        "--port",
        port,
      ],
      factory.root,
    );
    assert.equal(started.code, 0, started.said);
    const id =
      /^(X-\d+) started: http:\/\/localhost:\d+\/explorations\/X-\d+$/.exec(
        started.said,
      )?.[1];
    assert.ok(id, started.said);
    assert.equal(
      factory.store.get("explorations", id)?.idea,
      "Buttons are hard to hit.",
    );
    const listed = await said(["explorations", "--port", port], factory.root);
    assert.match(listed.said, new RegExp(`${id} +Bigger buttons`));
    const shown = await said(["show", id, "--port", port], factory.root);
    assert.match(shown.said, new RegExp(`^${id} · Bigger buttons`));
    assert.match(shown.said, /Page: http:\/\/localhost:\d+\/explorations\//);
    const spoke = await said(
      ["say", id, "Make", "them", "bigger", "--port", port],
      factory.root,
    );
    assert.equal(spoke.code, 0, spoke.said);
  } finally {
    factory.close();
  }
});

test("the assistant reads the run history as JSON, with the filters it is given", async () => {
  const factory = await kobbleFactory();
  const port = new URL(factory.base).port;
  try {
    const read = await said(
      ["history", "--card", "755", "--reason", "environment", "--port", port],
      factory.root,
    );
    assert.equal(read.code, 0, read.said);
    const history = JSON.parse(read.said) as {
      count: number;
      days: number;
      reasons: unknown[];
    };
    assert.equal(history.days, 30);
    assert.equal(history.count, 0);
    assert.deepEqual(history.reasons, []);
  } finally {
    factory.close();
  }
});

test("without a running factory, a wrong command or a wrong port, it says so", async () => {
  const project = mkdtempSync(join(tmpdir(), "kobble-command-"));
  const factory = join(project, "factory");
  mkdirSync(join(factory, "settings"), { recursive: true });
  writeFileSync(join(factory, "factory.json"), "{}");
  const none = await said(["explorations"], project);
  assert.equal(none.code, 1);
  assert.match(none.said, /not running/);
  assert.equal((await said(["fly"], project)).code, 2);
  assert.equal((await said(["board", "--port", "abc"], project)).code, 2);
  assert.match((await said([], project)).said, /kobble explore <title>/);
  assert.equal((await said(["say", "X-1", "--port", "1"], project)).code, 1);
});

test("the factory's running record holds its port while it runs, and only its own", () => {
  const factory = join(mkdtempSync(join(tmpdir(), "running-")), "factory");
  mkdirSync(join(factory, "settings"), { recursive: true });
  assert.equal(runningPort(factory), null);
  keepRunning(factory, 4310);
  assert.equal(runningPort(factory), 4310);
  // Another process's record is not this one's to drop; a dead one counts
  // as not running.
  writeFileSync(join(factory, RUNNING_FILE), '{"port":4311,"pid":999999}');
  forgetRunning(factory);
  assert.equal(runningPort(factory), null);
  keepRunning(factory, 4312);
  forgetRunning(factory);
  assert.equal(runningPort(factory), null);
});

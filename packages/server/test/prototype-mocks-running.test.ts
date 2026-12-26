import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type TestContext, test } from "node:test";

import { readCompany, saveCompany } from "@software-factory/core";

import { versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode, type VersionRun } from "../src/prototypes/mode.ts";
import { git, inGit } from "./git-project.ts";

// A running prototype with mocks: the start command is told where they are,
// says where the real backend is, and the run carries the list of them.

// An app and its backend in one script: the app's backend address is the
// mocks', so the app's own address is said to be that one.
const APP = `
const http = require("http");
const backend = http.createServer((q, r) => {
  r.setHeader("content-type", "application/json");
  r.end(JSON.stringify({ from: "backend" }));
});
backend.listen(0, "127.0.0.1", () => {
  if (process.argv[2] !== "mocked")
    console.log("FACTORY_BACKEND_URL=http://127.0.0.1:" + backend.address().port);
  console.log("FACTORY_URL=" + process.env.FACTORY_MOCKS_URL);
});
`;

const SAVE = `export default {
  name: "Saving a note",
  request: "PUT /api/note",
  answer: ({ body, memory }) => {
    if (body) memory.note = body.note;
    return { body: { note: memory.note } };
  },
};`;

function project(t: TestContext, start = "node app.cjs") {
  const parent = mkdtempSync(join(tmpdir(), "mocked-"));
  const folder = join(parent, "shop");
  const root = join(folder, "factory");
  mkdirSync(join(root, "kobble"), { recursive: true });
  mkdirSync(join(folder, "prototype-mocks"), { recursive: true });
  writeFileSync(join(root, "factory.json"), JSON.stringify({ name: "Shop" }));
  const read = readCompany(join(root, "factory.json"));
  assert.ok("company" in read);
  saveCompany(root, {
    ...read.company,
    prototype: { start, reset: start },
  });
  writeFileSync(join(folder, "app.cjs"), APP);
  writeFileSync(join(folder, "prototype-mocks", "note.mjs"), SAVE);
  git(folder, "init", "--quiet", "--initial-branch=main");
  inGit(folder);
  git(folder, "branch", "proto/a");
  const open: PrototypeMode[] = [];
  t.after(() => {
    for (const mode of open) mode.close();
    rmSync(parent, { recursive: true, force: true });
  });
  return {
    mode: () => {
      const mode = new PrototypeMode({
        project: folder,
        root,
        onChange: () => undefined,
        copyOf: (idea, key) => versionCopy(folder, idea, key, "proto/a"),
      });
      open.push(mode);
      return mode;
    },
  };
}

async function running(mode: PrototypeMode): Promise<VersionRun> {
  const until = Date.now() + 30_000;
  for (;;) {
    const run = mode.runOf("X-1", "A");
    assert.notEqual(run.state, "failed", run.output.join("\n"));
    if (run.state === "running") return run;
    assert.ok(Date.now() < until, "it never came up");
    await new Promise((done) => setTimeout(done, 50));
  }
}

async function note(run: VersionRun, text?: string): Promise<unknown> {
  const answer = await fetch(`${run.url ?? ""}/api/note`, {
    method: "PUT",
    ...(text
      ? {
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ note: text }),
        }
      : {}),
  });
  return ((await answer.json()) as { note?: string }).note;
}

test("the app reaches the mocks, what is new is listed, the rest is the real backend", async (t) => {
  const mode = project(t).mode();
  await mode.start("X-1", "A");
  const run = await running(mode);
  // The list comes a moment after the app.
  while (!mode.runOf("X-1", "A").mocks?.list.length)
    await new Promise((done) => setTimeout(done, 50));
  assert.deepEqual(mode.runOf("X-1", "A").mocks, {
    whole: false,
    list: [{ name: "Saving a note", kind: "write" }],
  });
  const real = await fetch(`${run.url ?? ""}/api/orders`);
  assert.deepEqual(await real.json(), { from: "backend" });
});

test("what a mock remembers is there after Kobble starts again, and Start over clears it", async (t) => {
  const on = project(t);
  const first = on.mode();
  await first.start("X-1", "A");
  assert.equal(await note(await running(first), "ring twice"), "ring twice");
  first.close();

  const second = on.mode();
  await second.start("X-1", "A");
  assert.equal(await note(await running(second)), "ring twice");

  await second.startOver("X-1", "A");
  assert.equal(await note(await running(second)), undefined);
});

test("a start that names no backend is mocked as a whole", async (t) => {
  const mode = project(t, "node app.cjs mocked").mode();
  await mode.start("X-1", "A");
  const run = await running(mode);
  assert.equal(run.mocks?.whole, true);
});

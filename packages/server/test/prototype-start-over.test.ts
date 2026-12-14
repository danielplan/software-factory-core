import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore, readCompany, saveCompany } from "@software-factory/core";

import { versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode, type VersionRun } from "../src/prototypes/mode.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";

// Start over (prototype.reset): the prototype stops and starts again with
// its data made again from the demo, its own command in the place of start.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

// A page on a free port, said by its FACTORY_URL line.
const SERVER = `node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port))"`;

function project(prototype: Record<string, string>) {
  const parent = mkdtempSync(join(tmpdir(), "over-"));
  const folder = join(parent, "shop");
  const root = join(folder, "factory");
  mkdirSync(join(root, "kobble"), { recursive: true });
  writeFileSync(join(root, "factory.json"), JSON.stringify({ name: "Shop" }));
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  const read = readCompany(join(root, "factory.json"));
  assert.ok("company" in read);
  saveCompany(root, {
    ...read.company,
    prototype: { start: SERVER, ...prototype },
  });
  git(folder, "init", "--quiet", "--initial-branch=main");
  inGit(folder);
  const store = new KobbleStore(root);
  for (const thing of store.board("X-1").things)
    if (thing.kind === "prototype") git(folder, "branch", thing.branch);
  return { folder, root };
}

function modeOf(on: ReturnType<typeof project>): PrototypeMode {
  return new PrototypeMode({
    project: on.folder,
    root: on.root,
    onChange: () => undefined,
    copyOf: (idea, key) =>
      versionCopy(on.folder, idea, key, `proto/${idea}-${key.toLowerCase()}`),
  });
}

async function settled(mode: PrototypeMode): Promise<VersionRun> {
  const until = Date.now() + 20_000;
  for (;;) {
    const run = mode.runOf("X-1", "A");
    if (run.state === "running" || run.state === "failed") return run;
    assert.ok(Date.now() < until, "it never came up");
    await new Promise((done) => setTimeout(done, 50));
  }
}

test("Start over stops the prototype and starts it again with the project's reset command", async () => {
  const on = project({
    stop: "echo stopped > stopped.txt",
    reset: `echo fresh > reset.txt && ${SERVER}`,
  });
  const mode = modeOf(on);
  try {
    assert.equal(mode.canStartOver(), true);
    await mode.start("X-1", "A");
    const first = await settled(mode);
    assert.equal(first.state, "running");
    const folder = mode.copyOf("X-1", "A").folder;
    assert.equal(existsSync(join(folder, "reset.txt")), false);

    const during = await mode.startOver("X-1", "A");
    // At once the card shows its starting state, with no address.
    assert.equal(during.state, "starting");
    assert.equal(during.url, null);
    const again = await settled(mode);
    assert.equal(again.state, "running");
    assert.notEqual(again.url, first.url);
    assert.equal(existsSync(join(folder, "stopped.txt")), true);
    assert.equal(existsSync(join(folder, "reset.txt")), true);
  } finally {
    mode.close();
  }
});

test("without a reset command there is no Start over, and asking for it says why", async () => {
  const mode = modeOf(project({}));
  try {
    assert.equal(mode.canStartOver(), false);
    await assert.rejects(mode.startOver("X-1", "A"), /no reset command/);
  } finally {
    mode.close();
  }
});

test("Start over while it is already starting leaves it as it is", async () => {
  const mode = modeOf(project({ reset: SERVER }));
  try {
    await mode.start("X-1", "A");
    const before = mode.runOf("X-1", "A");
    assert.equal(before.state, "starting");
    const run = await mode.startOver("X-1", "A");
    assert.equal(run.state, "starting");
    assert.equal((await settled(mode)).state, "running");
  } finally {
    mode.close();
  }
});

test("the board's Start over button restarts it, and the page says whether it can", async () => {
  const factory = await explorationsFactory([], SERVER);
  try {
    assert.equal((await factory.page("X-1")).canStartOver, false);
    const refused = await factory.press("/start-over", {
      id: "X-1",
      key: "A",
    });
    assert.equal(refused.status, 409);
    const read = readCompany(join(factory.root, "factory.json"));
    assert.ok("company" in read);
    const { prototype } = read.company;
    assert.ok(prototype);
    saveCompany(factory.root, {
      ...read.company,
      prototype: { ...prototype, reset: SERVER },
    });
    assert.equal((await factory.page("X-1")).canStartOver, true);
    await factory.press("/open", { id: "X-1", key: "A" });
    const run = async () =>
      (await factory.page("X-1")).runs.find((one) => one.version === "A");
    for (;;) {
      if ((await run())?.state === "running") break;
      await new Promise((done) => setTimeout(done, 50));
    }
    const first = (await run())?.url;
    const over = await factory.press("/start-over", { id: "X-1", key: "A" });
    assert.equal(over.status, 200);
    for (;;) {
      const now = await run();
      if (now?.state === "running" && now.url !== first) break;
      await new Promise((done) => setTimeout(done, 50));
    }
  } finally {
    await factory.close();
  }
});

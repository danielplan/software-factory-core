import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore, readCompany, saveCompany } from "@software-factory/core";

import { ownSituations } from "../src/prototypes/own-situations.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode, type VersionRun } from "../src/prototypes/mode.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";
import { waitTime } from "./waiting.ts";

// Start over (prototype.reset): the prototype stops and starts again with
// its data made again from the demo, its own command in the place of start.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

// A page on a free port, said by its FACTORY_URL line.
const SERVER = `node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port))"`;

function project(prototype: Record<string, unknown>) {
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
  const inTime = waitTime();
  for (;;) {
    const run = mode.runOf("X-1", "A");
    if (run.state === "running" || run.state === "failed") return run;
    assert.ok(inTime(), "it never came up");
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

// Situations of the project's own demo (prototype.situations): switching one
// runs the reset command told the situation (FACTORY_SITUATION).

const SITUATIONS = [
  { key: "first-visit", name: "A first visit" },
  { key: "busy-week", name: "A busy week" },
];

// A command that writes the situation it was told, then serves a page.
const writing = (file: string) =>
  `echo "$FACTORY_SITUATION" > ${file} && ${SERVER}`;

test("a prototype starts in the first situation, and switching runs the reset command told the new one", async () => {
  const mode = modeOf(
    project({
      start: writing("started.txt"),
      reset: writing("reset.txt"),
      situations: SITUATIONS,
    }),
  );
  try {
    assert.deepEqual(ownSituations(mode.options.root), SITUATIONS);
    assert.equal(mode.situationOf("X-1", "A"), "first-visit");
    await mode.start("X-1", "A");
    assert.equal((await settled(mode)).state, "running");
    const folder = mode.copyOf("X-1", "A").folder;
    const told = (file: string) =>
      readFileSync(join(folder, file), "utf8").trim();
    assert.equal(told("started.txt"), "first-visit");

    const during = await mode.switchTo("X-1", "A", "busy-week");
    assert.equal(during.state, "starting");
    assert.equal((await settled(mode)).state, "running");
    assert.equal(told("reset.txt"), "busy-week");
    assert.equal(mode.runOf("X-1", "A").situation, "busy-week");
    // Starting over keeps the situation it is in.
    await mode.startOver("X-1", "A");
    assert.equal((await settled(mode)).state, "running");
    assert.equal(told("reset.txt"), "busy-week");
  } finally {
    mode.close();
  }
});

test("a situation nobody named is refused, and a project naming none has none", async () => {
  const mode = modeOf(project({ reset: SERVER, situations: SITUATIONS }));
  const none = modeOf(project({ reset: SERVER }));
  try {
    await assert.rejects(
      mode.switchTo("X-1", "A", "holidays"),
      /There is no situation holidays\. The situations: first-visit, busy-week/,
    );
    assert.deepEqual(ownSituations(none.options.root), []);
    assert.equal(none.situationOf("X-1", "A"), null);
    await assert.rejects(
      none.switchTo("X-1", "A", "first-visit"),
      /has no situations/,
    );
  } finally {
    mode.close();
    none.close();
  }
});

// What a start again keeps: the situation shown, and how a switch shows.

test("a switch shows what it is made for until it runs, and the one already shown is left as it is", async () => {
  const mode = modeOf(
    project({
      start: writing("started.txt"),
      reset: writing("reset.txt"),
      situations: SITUATIONS,
    }),
  );
  try {
    await mode.start("X-1", "A");
    assert.equal((await settled(mode)).state, "running");
    const folder = mode.copyOf("X-1", "A").folder;
    // Already first-visit: nothing starts again.
    const same = await mode.switchTo("X-1", "A", "first-visit");
    assert.equal(same.state, "running");
    assert.equal(existsSync(join(folder, "reset.txt")), false);

    const during = await mode.switchTo("X-1", "A", "busy-week");
    assert.equal(during.state, "starting");
    // Not the new one yet: it still shows the first.
    assert.notEqual(during.situation, "busy-week");
    assert.equal(during.switching, "busy-week");
    // Asked again while it is made for it: left as it is.
    const twice = await mode.switchTo("X-1", "A", "busy-week");
    assert.equal(twice.state, "starting");
    const run = await settled(mode);
    assert.equal(run.situation, "busy-week");
    assert.equal(run.switching, undefined);
    // Now on it: asking again does nothing.
    rmSync(join(folder, "reset.txt"));
    await mode.switchTo("X-1", "A", "busy-week");
    assert.equal(mode.runOf("X-1", "A").state, "running");
    assert.equal(existsSync(join(folder, "reset.txt")), false);
  } finally {
    mode.close();
  }
});

test("the situation shown is remembered when the factory starts again", async () => {
  const on = project({
    start: writing("started.txt"),
    reset: writing("reset.txt"),
    situations: SITUATIONS,
  });
  const before = modeOf(on);
  const after = modeOf(on);
  try {
    await before.start("X-1", "A");
    await settled(before);
    await before.switchTo("X-1", "A", "busy-week");
    const first = await settled(before);
    assert.equal(first.situation, "busy-week");

    await after.start("X-1", "A");
    const run = await settled(after);
    assert.equal(run.url, first.url);
    assert.equal(run.situation, "busy-week");
    assert.equal(after.situationOf("X-1", "A"), "busy-week");
    // Start over, after the restart, makes the data of the same situation.
    await after.startOver("X-1", "A");
    await settled(after);
    assert.equal(
      readFileSync(join(after.copyOf("X-1", "A").folder, "reset.txt"), "utf8"),
      "busy-week\n",
    );
  } finally {
    after.close();
    before.close();
  }
});

test("a situation the prototype's own copy does not know is not offered or switched to", async () => {
  const on = project({
    start: writing("started.txt"),
    reset: writing("reset.txt"),
    situations: SITUATIONS,
  });
  const mode = modeOf(on);
  try {
    await mode.start("X-1", "A");
    assert.deepEqual(mode.runOf("X-1", "A").knows, [
      "first-visit",
      "busy-week",
    ]);
    await settled(mode);
    await mode.stop("X-1", "A");
    // An older branch: its own company file names no situations.
    const file = join(
      mode.copyOf("X-1", "A").folder,
      "factory",
      "factory.json",
    );
    const company = JSON.parse(readFileSync(file, "utf8")) as {
      prototype: Record<string, unknown>;
    };
    delete company.prototype.situations;
    writeFileSync(file, JSON.stringify(company));
    await mode.start("X-1", "A");
    await settled(mode);
    assert.deepEqual(mode.runOf("X-1", "A").knows, []);
    await assert.rejects(
      mode.switchTo("X-1", "A", "busy-week"),
      /does not know that situation/,
    );
  } finally {
    mode.close();
  }
});

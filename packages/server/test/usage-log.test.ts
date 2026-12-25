import assert from "node:assert/strict";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  closeUsageNotice,
  CORE_VERSION,
  generalRoot,
  KobbleStore,
  usageFolder,
  usageIsOn,
  usageNoticeDue,
} from "@software-factory/core";

import { LoggedStore } from "../src/kobble/logged-store.ts";
import { UsageLog } from "../src/kobble/usage-log.ts";
import { pictureOfPrototype } from "../src/kobble/usage-pictures.ts";

// The usage log: on unless switched off, every change to an exploration as
// one line, prototype pictures when one is opened; it never stops anyone.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

function factory() {
  const project = mkdtempSync(join(tmpdir(), "usage-"));
  const root = join(project, "factory");
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  return { project, root };
}

function lines(folder: string) {
  return readFileSync(join(folder, "usage.jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

test("the usage log is on when nothing was chosen; who chose off keeps off", () => {
  const { project, root } = factory();
  assert.equal(usageIsOn(root), true);
  assert.equal(usageFolder(root, project), `${project}-usage`);
  writeFileSync(join(root, "team.env"), "FACTORY_USAGE_LOG=off\n");
  assert.equal(usageIsOn(root), false);
  assert.equal(usageFolder(root, project), null);
  // Chosen where it was saved before team.env, too.
  rmSync(join(root, "team.env"));
  mkdirSync(join(root, "settings"));
  writeFileSync(
    join(root, "settings", "factory.env"),
    "FACTORY_USAGE_LOG=off\n",
  );
  assert.equal(usageFolder(root, project), null);
});

test("the notice is due only while the default switched the log on, and never after closing", () => {
  const { root } = factory();
  assert.equal(usageNoticeDue(root), true);
  for (const chosen of ["on", "off"]) {
    writeFileSync(join(root, "team.env"), `FACTORY_USAGE_LOG=${chosen}\n`);
    assert.equal(usageNoticeDue(root), false);
  }
  rmSync(join(root, "team.env"));
  closeUsageNotice(root);
  assert.equal(usageNoticeDue(root), false);
});

test("each line says which Kobble version wrote it, also next to a prototype's own version", () => {
  const folder = mkdtempSync(join(tmpdir(), "usage-"));
  new UsageLog(folder).write("X-1", [
    { event: "version-restored", version: 3 },
  ]);
  const [line] = lines(folder);
  assert.equal(line?.kobble, CORE_VERSION);
  assert.equal(line.version, 3);
});

test("a folder that cannot be written to stops nothing", () => {
  const folder = join(mkdtempSync(join(tmpdir(), "usage-")), "taken");
  writeFileSync(folder, "a file, not a folder");
  const usage = new UsageLog(folder);
  assert.doesNotThrow(() => {
    usage.write("X-1", [{ event: "created" }]);
    usage.keep("X-1", "a.patch", "diff");
  });
});

test("the team's folder setting, next to the project by default", () => {
  const { project, root } = factory();
  mkdirSync(join(root, "settings"));
  // The folder is general: this computer's, in Kobble's home, for every project.
  process.env.SOFTWARE_FACTORY_HOME = join(project, "..", "home");
  mkdirSync(join(generalRoot(), "settings"), { recursive: true });
  const general = join(generalRoot(), "settings", "factory.env");
  writeFileSync(general, "FACTORY_USAGE_FOLDER=study\n");
  writeFileSync(
    join(root, "settings", "factory.env"),
    "FACTORY_USAGE_LOG=on\n",
  );
  assert.equal(usageFolder(root, project), join(project, "study"));
  // Switched for the team in team.env; the folder stays this computer's.
  rmSync(join(root, "settings", "factory.env"));
  writeFileSync(general, "FACTORY_USAGE_FOLDER=mine\n");
  writeFileSync(join(root, "team.env"), "FACTORY_USAGE_LOG=off\n");
  assert.equal(usageFolder(root, project), null);
  writeFileSync(join(root, "team.env"), "FACTORY_USAGE_LOG=on\n");
  assert.equal(usageFolder(root, project), join(project, "mine"));
});

test("every change to an exploration is one line: made, said, board, status", () => {
  const { project, root } = factory();
  const folder = join(project, "log");
  const store = new LoggedStore(root, project, new UsageLog(folder));
  const plain = new KobbleStore(root);
  const [first] = plain.all("explorations");
  assert.ok(first);
  store.put("explorations", { ...first, id: "X-90", title: "New one" });
  store.put("explorations", {
    ...first,
    id: "X-90",
    title: "Renamed",
    status: "dropped",
  });
  store.saveConversation("X-90", {
    session: null,
    messages: [
      { from: "you", text: "Hello" },
      { from: "kobold", text: "Hi" },
    ],
  });
  const board = plain.board(first.id);
  store.saveBoard("X-90", board);
  store.saveBoard("X-90", board);
  const events = lines(folder).map((one) => one.event);
  assert.deepEqual(events.slice(0, 5), [
    "created",
    "renamed",
    "status",
    "you-said",
    "kobold-said",
  ]);
  assert.equal(
    events.filter((e) => e === "board").length,
    board.things.length > 0 ? 1 : 0,
  );
  assert.ok(lines(folder).every((one) => one.exploration === "X-90"));
  store.put("personas", plain.all("personas")[0]!);
});

test("a prototype asked for, made and agreed is written down", async () => {
  const { boardEvents } = await import("../src/kobble/usage-log.ts");
  const thing = {
    id: "prototype-a",
    kind: "prototype" as const,
    agreed: false,
    place: null,
    by: "person" as const,
    key: "A",
    name: "List",
    difference: "a list",
    branch: "proto/X-1-a",
    tests: [],
  };
  const empty = { things: [], links: [] };
  const asked = { things: [thing], links: [] };
  const made = { things: [{ ...thing, said: "Added a list." }], links: [] };
  const agreed = {
    things: [{ ...thing, said: "Added a list.", agreed: true }],
    links: [],
  };
  type Shown = Parameters<typeof boardEvents>[0];
  const kinds = (a: unknown, b: unknown) =>
    boardEvents(a as Shown, b as Shown).map((e) => e.event);
  assert.deepEqual(kinds(empty, asked), ["board", "prototype-asked"]);
  assert.deepEqual(kinds(asked, made), ["board", "prototype-made"]);
  assert.deepEqual(kinds(made, agreed), ["board", "prototype-agreed"]);
});

test("a picture of an opened prototype at two widths; none when it cannot", async () => {
  const folder = mkdtempSync(join(tmpdir(), "usage-"));
  const usage = new UsageLog(folder, () => new Date(0));
  const taken: string[] = [];
  await pictureOfPrototype({
    usage,
    exploration: "X-1",
    key: "A",
    address: () => Promise.resolve("http://127.0.0.1:5301"),
    photograph: (_url, file, size) => {
      taken.push(size);
      writeFileSync(file, "png");
      return Promise.resolve();
    },
    now: new Date(0),
  });
  assert.deepEqual(taken, ["1440,900", "390,844"]);
  assert.equal(readdirSync(join(folder, "prototypes", "X-1")).length, 2);
  assert.equal(lines(folder)[0]?.event, "prototype-opened");
  await pictureOfPrototype({
    usage,
    exploration: "X-2",
    key: "A",
    address: () => Promise.reject(new Error("did not start")),
  });
  assert.ok(!existsSync(join(folder, "prototypes", "X-2")));
});

test("a concept put on the board for the first time is written down once", async () => {
  const { boardEvents } = await import("../src/kobble/usage-log.ts");
  const concept = {
    id: "concept-a",
    kind: "concept" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    title: "Hash",
    what: "A scrambled copy of a code that cannot be turned back.",
    here: "The activation code is kept only as a hash.",
  };
  const empty = { things: [], links: [] } as never;
  const withConcept = { things: [concept], links: [] } as never;
  const first = boardEvents(empty, withConcept).filter(
    (one) => one.event === "concept-explained",
  );
  assert.deepEqual(first, [
    {
      event: "concept-explained",
      title: concept.title,
      what: concept.what,
      here: concept.here,
    },
  ]);
  assert.equal(
    boardEvents(withConcept, withConcept).filter(
      (one) => one.event === "concept-explained",
    ).length,
    0,
  );
});

test("the Expert's points, the team's decisions, house rules and the switch go to the log", async () => {
  const { logDecision, saveHouseRules, saveExpertSettings } =
    await import("../src/extensions/explorations/expert-files.ts");
  const { project, root } = factory();
  const folder = join(project, "log");
  const store = new LoggedStore(root, project, new UsageLog(folder));
  const [first] = new KobbleStore(root).all("explorations");
  assert.ok(first);
  const id = first.id;
  const point = {
    id: "E-1",
    area: "tech" as const,
    todo: "Ask for a second code given at the sale.",
    why: "Common practice.",
    smaller: [],
    state: "open" as const,
  };
  const before = store.conversation(id);
  store.saveConversation(id, {
    ...before,
    messages: [
      ...before.messages,
      {
        from: "expert",
        text: "Anyone with the code could claim the unit.",
        point,
      },
    ],
  });
  logDecision(store, {
    exploration: id,
    point: "E-1",
    by: "tech",
    what: "Anyone with the code could claim the unit.",
    suggestion: point.todo,
    act: "kept",
    reason: "We meet every buyer.",
  });
  saveHouseRules(store, {
    rules: [
      {
        id: "H-1",
        by: "tech",
        text: "We meet every buyer.",
        state: "proposed",
        from: ["D-1"],
        added: "2026-12-03T10:03:00.000Z",
      },
    ],
  });
  saveExpertSettings(store, { speakUp: true });
  saveExpertSettings(store, { speakUp: false });
  const events = lines(folder);
  assert.deepEqual(
    events.map((one) => one.event),
    ["expert-said", "point-decided", "house-rule-proposed", "expert-jumps-in"],
  );
  const [said] = events.filter((one) => one.event === "expert-said");
  assert.equal((said?.point as { area: string }).area, "tech");
  const [decided] = events.filter((one) => one.event === "point-decided");
  assert.ok(decided);
  assert.equal(decided.act, "kept");
  assert.equal(decided.point, "E-1");
  assert.equal(decided.reason, "We meet every buyer.");
  assert.equal(decided.exploration, id);
  const [switched] = events.filter((one) => one.event === "expert-jumps-in");
  assert.ok(switched);
  assert.equal(switched.on, false);
  assert.equal(switched.exploration, null);
});

test("without the usage log the Expert's files are written as before", async () => {
  const { saveExpertSettings, expertSettingsOf } =
    await import("../src/extensions/explorations/expert-files.ts");
  const { root } = factory();
  const plain = new KobbleStore(root);
  saveExpertSettings(plain, { speakUp: false });
  assert.equal(expertSettingsOf(plain).speakUp, false);
});

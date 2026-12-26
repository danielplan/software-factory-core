import assert from "node:assert/strict";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { LoggedStore } from "../src/kobble/logged-store.ts";
import { storeOf } from "../src/kobble/records.ts";
import { UsageLog } from "../src/kobble/usage-log.ts";
import { savePlan } from "../src/extensions/explorations/plan-text.ts";
import { boardActed } from "../src/extensions/explorations/talk-things.ts";
import { ACME, card, factory, linesOf, started } from "./usage-helpers.ts";

// The usage log's lines: once each, with their version, and never in the way.

test("own files are written again only when they change", () => {
  const { root, folder, store, id } = started();
  const talk = { session: null, messages: [] };
  store.saveConversation(id, talk);
  store.saveConversation(id, talk);
  mkdirSync(join(root, "expert"), { recursive: true });
  writeFileSync(join(root, "expert", "money.md"), "Say the price.\n");
  store.saveConversation(id, talk);
  store.saveConversation(id, talk);
  const own = linesOf(folder).filter((one) => one.event === "own-files");
  assert.deepEqual(
    own.map((one) => one.files),
    [[], [{ agent: "expert", name: "money.md", text: "Say the price.\n" }]],
  );
});

test("a line is logged once, said while Doodle answers or saved after", () => {
  const { folder, store, id } = started();
  const you = { from: "you" as const, text: "Hello" };
  const hi = { from: "kobold" as const, text: "Hi" };
  store.noteSaid(id, [you]);
  store.noteSaid(id, [hi, you]);
  store.saveConversation(id, { session: null, messages: [hi, you] });
  // The same words again are a new line.
  store.saveConversation(id, { session: null, messages: [hi, you, you] });
  const said = linesOf(folder).filter((one) => one.event.endsWith("-said"));
  assert.deepEqual(
    said.map((one) => one.text),
    ["Hello", "Hi", "Hello"],
  );
});

test("an update in the middle: each line names its own version, older lines stay", () => {
  const { root, project, folder, id } = started("1.0.0");
  const old = '{"at":"2025-01-01T00:00:00.000Z","event":"created"}';
  appendFileSync(join(folder, "usage.jsonl"), `${old}\n`);
  new LoggedStore(
    root,
    project,
    new UsageLog(folder, () => new Date(), "2.0.0"),
  ).savePlan(id, "New words.");
  const lines = linesOf(folder);
  assert.deepEqual(
    lines.filter((one) => one.event !== "own-files").map((one) => one.kobble),
    ["1.0.0", undefined, "2.0.0"],
  );
});

test("the log off writes nothing; a log that cannot be written stops nothing", () => {
  const { project, root } = factory();
  cpSync(join(ACME, "factory", "factory.json"), join(root, "factory.json"));
  writeFileSync(join(root, "team.env"), "FACTORY_USAGE_LOG=off\n");
  const off = storeOf(root, project);
  assert.ok(off && !(off instanceof LoggedStore));
  assert.ok(!existsSync(`${project}-usage`));

  const taken = join(project, "taken");
  writeFileSync(taken, "a file, not a folder");
  const store = new LoggedStore(root, project, new UsageLog(taken));
  const [first] = store.all("explorations");
  assert.ok(first);
  savePlan(store, first.id, "Words.", "person");
  store.saveConversation(first.id, {
    session: null,
    messages: [{ from: "you", text: "Hello" }],
  });
  boardActed(
    { store, maker: null },
    first.id,
    { act: "card", title: "Ways", content: "one" },
    "kobold",
  );
  assert.equal(store.plan(first.id), "Words.");
  assert.equal(store.conversation(first.id).messages.length, 1);
  assert.ok(card(store, first.id, "Ways"));
});

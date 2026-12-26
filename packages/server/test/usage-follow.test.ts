import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { type Board, CORE_VERSION, run } from "@software-factory/core";

import { saveBoardBy } from "../src/kobble/logged-store.ts";
import { savePlan } from "../src/extensions/explorations/plan-text.ts";
import { ownThings } from "../src/extensions/explorations/own-things.ts";
import { sketchSent } from "../src/extensions/explorations/sketch-send.ts";
import { boardActed } from "../src/extensions/explorations/talk-things.ts";
import { openedAddress } from "../src/extensions/explorations/usage.ts";
import type { ExplorationTalks } from "../src/extensions/explorations/talks.ts";
import { card, linesOf, oneOf, started } from "./usage-helpers.ts";

// One exploration followed from the first message to what was sent, out of
// the usage log's folder alone.

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ";

// Doodle stands still: what is said to it goes nowhere.
const talks = {
  asking: {
    personSaid: () => undefined,
    showing: () => undefined,
  },
  say: () => Promise.resolve(),
  sayNow: () => undefined,
  personDid: () => undefined,
} as unknown as ExplorationTalks;

const git = async (project: string, ...args: string[]) =>
  (
    await run("git", [
      "-C",
      project,
      "-c",
      "user.name=T",
      "-c",
      "user.email=t@t",
      ...args,
    ])
  ).trim();

// A project with a prototype's branch: two changes on top of main.
async function withBranch(project: string) {
  await git(project, "init", "-q", "-b", "main");
  writeFileSync(join(project, "app.txt"), "before\n");
  await git(project, "add", "app.txt");
  await git(project, "commit", "-q", "-m", "start");
  await git(project, "checkout", "-q", "-b", "proto/X-90-a");
  const commit = async (text: string) => {
    writeFileSync(join(project, "app.txt"), `${text}\n`);
    await git(project, "commit", "-q", "-am", text);
    return git(project, "rev-parse", "HEAD");
  };
  const commits = [await commit("a list"), await commit("a bigger list")];
  await git(project, "checkout", "-q", "main");
  return commits;
}

test("one exploration is followed from the first message to what was sent", async () => {
  const { project, root, folder, store, id } = started();
  const [first, second] = await withBranch(project);
  assert.ok(first && second);
  mkdirSync(join(root, "doodle", "docs"), { recursive: true });
  writeFileSync(join(root, "doodle", "docs", "our-way.md"), "Short cards.\n");

  // Said while Doodle answers, then saved once the turn is over.
  store.noteSaid(id, [{ from: "you", text: "Remind buyers" }]);
  const said = [
    { from: "you" as const, text: "Remind buyers" },
    { from: "kobold" as const, text: "Here are two ways." },
  ];
  store.saveConversation(id, { session: null, messages: said });

  const on = { store, maker: null };
  const act = (
    one: Parameters<typeof boardActed>[2],
    by: "kobold" | "person",
  ) => boardActed(on, id, one, by);
  act({ act: "card", title: "Ways", content: "one" }, "kobold");
  const ways = card(store, id, "Ways");
  act({ act: "card", id: ways, content: "two" }, "kobold");
  act({ act: "card", id: ways, content: "three" }, "kobold");
  act({ act: "version", id: ways, shown: 0 }, "person");
  act({ act: "card", title: "By post", content: "letters" }, "kobold");
  const post = card(store, id, "By post");
  act({ act: "away", ids: [post] }, "kobold");
  act({ act: "back", ids: [post] }, "person");

  sketchSent(store, talks, id, {
    act: "send",
    id: ways,
    words: "By mail",
    state: "mail",
  });
  ownThings(
    { store, talks } as unknown as Parameters<typeof ownThings>[0],
    id,
    {
      do: {
        act: "draw",
        on: null,
        at: { x: 0, y: 0 },
        points: [[1, 1]],
        picture: PNG,
      },
    },
  );

  // The running app, changed twice.
  const app = {
    id: "card-app",
    kind: "card" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    title: "The list",
    shown: 0,
    versions: [
      {
        title: "The list",
        content: "the list",
        format: "md" as const,
        at: "2026-01-01T00:00:00.000Z",
        by: "kobold" as const,
      },
    ],
    key: "A",
    branch: "proto/X-90-a",
    moments: [{ name: "Empty", opens: "/list?state=empty" }],
  };
  const version = (commit: string, what: string) => ({
    at: "2026-01-01T00:00:00.000Z",
    kind: "changed" as const,
    commit,
    what,
  });
  const withApp = (history: ReturnType<typeof version>[]) => {
    const board = store.board(id);
    const rest = board.things.filter((one) => one.id !== app.id);
    const next: Board = { ...board, things: [...rest, { ...app, history }] };
    saveBoardBy(store, id, next, "kobold");
  };
  withApp([version(first, "a list")]);
  withApp([version(first, "a list"), version(second, "a bigger list")]);
  await store.settled();

  const taken: string[] = [];
  openedAddress(
    { runs: () => [{ version: "A", url: "http://127.0.0.1:5301" }] as never },
    () => store,
    () => store.usage,
    (url, file) => {
      taken.push(url);
      writeFileSync(file, "png");
      return Promise.resolve();
    },
  )({ id, key: "A", name: "Empty" }, new URL("http://kobble.test"));
  await new Promise((done) => setImmediate(done));

  // The Expert's finding, then left by the team.
  const point = {
    id: "E-1",
    area: "tech" as const,
    todo: "Ask before sending.",
    why: "Common practice.",
    state: "open" as const,
  };
  const found = { from: "expert" as const, text: "Mail may bounce.", point };
  store.saveConversation(id, { session: null, messages: [...said, found] });
  store.saveConversation(id, {
    session: null,
    messages: [...said, { ...found, point: { ...point, state: "kept" } }],
  });

  savePlan(store, id, "## What it does\n\nReminds buyers.", "kobold");
  savePlan(store, id, "## What it does\n\nReminds buyers by mail.", "person");
  const sent = store.plan(id) ?? "";
  store.saveHandoff(id, `# Reminders\n\n${sent}\n`);
  const open = store.get("explorations", id);
  assert.ok(open);
  store.put("explorations", { ...open, status: "handed-off", work: 12 });

  // From here on, only the log's folder.
  const lines = linesOf(folder);
  const steps = lines
    .map((one) => one.event)
    .filter((event) => !["board", "file-kept"].includes(event));
  assert.deepEqual(steps, [
    "created",
    "own-files",
    "you-said",
    "kobold-said",
    "card-made",
    "card-changed",
    "card-changed",
    "card-gone-back",
    "card-made",
    "card-put-away",
    "card-brought-back",
    "card-tapped",
    "thing-added",
    "thing-added",
    "card-made",
    "app-changed",
    "prototype-asked",
    "app-changed",
    "address-opened",
    "expert-said",
    "point-state",
    "plan",
    "plan",
    "handoff-text",
    "status",
    "handed-off",
  ]);
  assert.ok(lines.every((one) => one.kobble === CORE_VERSION && one.computer));
  const times = lines.map((one) => String(one.at));
  assert.deepEqual(
    times,
    [...times].sort((a, b) => a.localeCompare(b)),
  );

  const changes = lines.filter((one) => one.event === "card-changed");
  assert.deepEqual(
    changes.map((one) => [one.content, one.by]),
    [
      ["two", "kobold"],
      ["three", "kobold"],
    ],
  );
  assert.deepEqual(
    [oneOf(lines, "card-gone-back").content, oneOf(lines, "card-put-away").by],
    ["one", "kobold"],
  );
  assert.equal(oneOf(lines, "card-brought-back").by, "person");
  assert.equal(oneOf(lines, "card-tapped").said, "On “Ways”: By mail.");
  assert.equal(oneOf(lines, "plan").by, "person");
  assert.equal(oneOf(lines, "plan").text, sent);
  assert.ok(String(oneOf(lines, "handoff-text").text).includes(sent));
  assert.equal(oneOf(lines, "handed-off").card, 12);

  const kept = lines.filter((one) => one.event === "file-kept");
  assert.ok(kept.length > 0);
  for (const one of kept) assert.ok(existsSync(join(folder, String(one.file))));
  const patches = lines.filter((one) => one.event === "app-changed");
  const patch = (commit: string) =>
    readFileSync(
      join(folder, "prototypes", id, `A-${commit.slice(0, 12)}.patch`),
      "utf8",
    );
  assert.equal(patches.length, 2);
  assert.match(patch(first), /\+a list/);
  assert.match(patch(second), /-a list[\s\S]*\+a bigger list/);
  assert.deepEqual(taken, [
    "http://127.0.0.1:5301/list?state=empty",
    "http://127.0.0.1:5301/list?state=empty",
  ]);
  const opened = oneOf(lines, "address-opened");
  assert.equal(opened.name, "Empty");
  assert.equal((opened.pictures as string[]).length, 2);
});

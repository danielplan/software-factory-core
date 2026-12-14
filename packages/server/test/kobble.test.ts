import assert from "node:assert/strict";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import type { CardView, WorkView } from "../src/api.ts";
import type { Cards } from "../src/cards/cards.ts";
import { fixSignal } from "../src/extensions/signals/actions.ts";
import {
  boardIdeas,
  columnOf,
  factoryView,
  type FactoryView,
} from "../src/extensions/factory/factory-view.ts";
import {
  type SignalsView,
  signalsView,
} from "../src/extensions/signals/views.ts";
import { plugsOf } from "./plugs.ts";
import { ACME, EXPORT, kobbleFactory } from "./kobble-factory.ts";
import { stage } from "./stage.ts";

// Kobble's Signals and Personas as the server serves them: the sync with
// the live app (the example company's export as a file, and a stand-in live
// app), and what the buttons change in the files.

test("before the live app is set up, sync is simply off", async () => {
  const factory = await kobbleFactory();
  try {
    const view = await factory.read<SignalsView>("/api/kobble/signals");
    // The example's new ones, newest first.
    assert.deepEqual(
      view.signals.map((s) => s.id),
      ["S-0011", "S-0010", "S-0007", "S-0005", "S-0004", "S-0003", "S-0002"],
    );
    assert.deepEqual(view.counts, { new: 7 });
    assert.deepEqual(view.sync, {
      connected: false,
      address: null,
      last: null,
      next: null,
      problem: null,
    });
    assert.deepEqual((await factory.press("/api/kobble/sync")).body.added, 0);
  } finally {
    factory.close();
  }
});

test("in setup there are no Kobble records yet", async () => {
  const { session, server, base } = await stage();
  try {
    const response = await fetch(`${base}/api/kobble/signals`);
    assert.equal(response.status, 409);
  } finally {
    session.close();
    server.close();
  }
});

test("a sync takes in the export once, newest first, with what exists already", async () => {
  const factory = await kobbleFactory(pathToFileURL(EXPORT).href);
  const events = await fetch(`${factory.base}/api/events`);
  const stream = events.body!.getReader();
  try {
    const first = await factory.press("/api/kobble/sync");
    assert.equal(first.body.added, 8);
    let told = "";
    while (!told.includes("kobble-changed")) {
      const { value } = await stream.read();
      told += new TextDecoder().decode(value);
    }
    const view = await factory.read<SignalsView>("/api/kobble/signals");
    assert.equal(view.counts.new, 15);
    assert.deepEqual(
      view.signals
        // The export's, newest first (the example's own are newer).
        .filter((s) => s.id >= "S-0012")
        .slice(0, 3)
        .map((s) => [s.id, s.personaName, s.already?.id]),
      [
        ["S-0019", "Mia", "X-1"],
        ["S-0018", null, undefined],
        ["S-0017", "Noah", undefined],
      ],
    );
    assert.equal(view.sync.connected, true);
    assert.equal(view.sync.problem, null);
    assert.ok(view.sync.last);
    assert.deepEqual(factory.store.sync().cursor, "2026-11-17T08:40:00.000Z");
    // The same export again: nothing new.
    assert.equal((await factory.press("/api/kobble/sync")).body.added, 0);
    assert.equal(factory.store.all("signals").length, 19);
  } finally {
    await stream.cancel();
    factory.close();
  }
});

test("the live app is asked from the cursor, with the token", async () => {
  const asked: { since: string | null; token: string | undefined }[] = [];
  let status = 200;
  const live = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    asked.push({
      since: url.searchParams.get("since"),
      token: request.headers.authorization,
    });
    response.writeHead(status, { "content-type": "application/json" });
    response.end(
      status === 200 ? readFileSync(EXPORT, "utf8") : '{"error":"no"}',
    );
  });
  await new Promise<void>((done) => live.listen(0, "127.0.0.1", done));
  const address = live.address();
  assert.ok(address && typeof address === "object");
  const factory = await kobbleFactory(
    `http://127.0.0.1:${String(address.port)}/api/kobble/export`,
  );
  try {
    assert.equal((await factory.press("/api/kobble/sync")).body.added, 8);
    assert.equal((await factory.press("/api/kobble/sync")).body.added, 0);
    assert.deepEqual(asked, [
      { since: null, token: "Bearer secret" },
      { since: "2026-11-17T08:40:00.000Z", token: "Bearer secret" },
    ]);
    // A failed sync keeps the signals and says why.
    status = 401;
    const failed = await factory.press("/api/kobble/sync");
    assert.deepEqual(failed.body.added, 0);
    const view = await factory.read<SignalsView>("/api/kobble/signals");
    assert.equal(view.counts.new, 15);
    assert.match(view.sync.problem ?? "", /does not accept the token/);
    status = 500;
    await factory.press("/api/kobble/sync");
    assert.match(
      (await factory.read<SignalsView>("/api/kobble/signals")).sync.problem ??
        "",
      /answered with an error \(500\)/,
    );
  } finally {
    factory.close();
    live.close();
  }
});

test("a sync that cannot read the export says why", async () => {
  const missing = await kobbleFactory(
    pathToFileURL(join(ACME, "nope.json")).href,
  );
  try {
    await missing.press("/api/kobble/sync");
    const { sync } = await missing.read<SignalsView>("/api/kobble/signals");
    assert.match(sync.problem ?? "", /export file cannot be read/);
  } finally {
    missing.close();
  }
  const wrong = await kobbleFactory(
    pathToFileURL(join(ACME, "README.md")).href,
  );
  try {
    writeFileSync(join(wrong.project, "export.json"), '{"events": 3}');
    writeFileSync(
      join(wrong.project, ".env"),
      `KOBBLE_LIVE_URL=${pathToFileURL(join(wrong.project, "export.json")).href}\n`,
    );
    await wrong.press("/api/kobble/sync");
    const { sync } = await wrong.read<SignalsView>("/api/kobble/signals");
    assert.match(sync.problem ?? "", /answer does not fit/);
    writeFileSync(
      join(wrong.project, ".env"),
      "KOBBLE_LIVE_URL=not an address\n",
    );
    await wrong.press("/api/kobble/sync");
    const later = await wrong.read<SignalsView>("/api/kobble/signals");
    assert.match(later.sync.problem ?? "", /not a web address/);
  } finally {
    wrong.close();
  }
});

test("Fix, Explore, Add to and Dismiss change the signal and its exploration", async () => {
  const factory = await kobbleFactory(pathToFileURL(EXPORT).href);
  try {
    await factory.press("/api/kobble/sync");
    // Only the factory's page may press them.
    assert.equal(
      (await factory.post("/api/kobble/signals/fix", { id: "S-0012" }, false))
        .status,
      403,
    );
    // Fix needs a connected board, and says how to connect one.
    const fixed = await factory.press("/api/kobble/signals/fix", {
      id: "S-0016",
    });
    assert.equal(fixed.status, 409);
    assert.match(String(fixed.body.error), /^No board is connected/);
    assert.equal(factory.store.get("signals", "S-0016")?.status, "new");

    // Already explored in X-1: added to it.
    await factory.press("/api/kobble/signals/explore", { id: "S-0012" });
    const x1 = factory.store.get("explorations", "X-1");
    assert.deepEqual(x1?.signals, ["S-0012"]);
    assert.deepEqual(factory.store.get("signals", "S-0012")?.to, "X-1");
    assert.deepEqual(
      factory.store.get("explorations", "X-1")?.heard.map((one) => one.id),
      ["S-0012"],
    );
    // The exploration still says what it heard where the signal file is not
    // (it stays on the computer that read the live app).
    rmSync(join(factory.store.root, "signals", "S-0012.json"));
    const page = await factory.read<{
      heard: { id: string; personaName: string | null }[];
      canRun: boolean;
    }>("/api/kobble/exploration?id=X-1");
    assert.deepEqual(
      page.heard.map((one) => [one.id, one.personaName]),
      [["S-0012", "Mia"]],
    );
    // Acme says no start command: its prototypes cannot run here, so the
    // board does not ask to start one (it would only be refused).
    assert.equal(page.canRun, false);

    // Nothing found: a new exploration, waiting.
    const made = await factory.press("/api/kobble/signals/explore", {
      id: "S-0014",
    });
    assert.deepEqual(
      { ...(made.body.exploration as object), created: "" },
      {
        id: "X-6",
        title: "The assistant could not repeat last Monday's order",
        status: "waiting",
        personas: ["bruno"],
        signals: ["S-0014"],
        heard: [
          {
            id: "S-0014",
            type: "request",
            source: "usage",
            persona: "bruno",
            at: "2026-11-16T09:20:00.000Z",
            text: "The assistant could not repeat last Monday's order. It can only show it.",
          },
        ],
        idea: "The assistant could not repeat last Monday's order. It can only show it.",
        created: "",
        work: null,
      },
    );
    await factory.press("/api/kobble/signals/dismiss", { id: "S-0013" });
    assert.equal(factory.store.get("signals", "S-0013")?.status, "dismissed");

    // Handled signals leave the list, and are not handled twice.
    const view = await factory.read<SignalsView>("/api/kobble/signals");
    assert.equal(view.counts.new, 12);
    const again = await factory.press("/api/kobble/signals/dismiss", {
      id: "S-0013",
    });
    assert.equal(again.status, 409);
    assert.equal(
      again.body.error,
      "Signal S-0013 is handled already (dismissed).",
    );
    assert.equal(
      (await factory.press("/api/kobble/signals/fix", { id: "S-0404" })).body
        .error,
      "There is no signal “S-0404”.",
    );
    assert.equal(
      (await factory.press("/api/kobble/signals/fix", {})).body.error,
      "Say which id.",
    );
  } finally {
    factory.close();
  }
});

test("an exploration that is no longer open gets no more signals", async () => {
  const factory = await kobbleFactory(pathToFileURL(EXPORT).href);
  try {
    await factory.press("/api/kobble/sync");
    const x1 = factory.store.get("explorations", "X-1");
    assert.ok(x1);
    factory.store.put("explorations", { ...x1, status: "dropped" });
    const made = await factory.press("/api/kobble/signals/explore", {
      id: "S-0019",
    });
    assert.equal((made.body.exploration as { id: string }).id, "X-6");
  } finally {
    factory.close();
  }
});

test("a Kobble file that does not fit is refused with its name", async () => {
  const factory = await kobbleFactory();
  try {
    writeFileSync(join(factory.store.root, "personas", "mia.json"), "{}");
    const response = await fetch(`${factory.base}/api/kobble/personas`);
    assert.equal(response.status, 409);
    assert.match(
      ((await response.json()) as { error: string }).error,
      /^personas\/mia.json does not fit/,
    );
  } finally {
    factory.close();
  }
});

test("Fix makes an issue in To do and the signal goes to it; the Factory board shows where things are", async () => {
  const factory = await kobbleFactory(pathToFileURL(EXPORT).href);
  try {
    await factory.press("/api/kobble/sync");
    const made: string[] = [];
    const stages: (string | undefined)[] = [];
    const cards = {
      // Made straight in To do: no read of the board right after adding.
      create: (title: string, _body: string, stage?: string) => {
        made.push(title);
        stages.push(stage);
        return Promise.resolve({ number: 77, url: "https://example.com/77" });
      },
    } as unknown as Cards;
    const signal = await fixSignal(factory.store, "S-0016", () => cards);
    assert.equal(signal.status, "fixed");
    assert.equal(signal.to, "#77");
    assert.deepEqual(made, [
      "Checkout stopped with an error: the payment service took too long to answer",
    ]);
    assert.deepEqual(stages, ["todo"]);
    const x1 = factory.store.get("explorations", "X-1");
    assert.ok(x1);
    factory.store.put("explorations", { ...x1, work: 51 });
    const card = (
      number: number,
      stage: CardView["stage"],
      closed = false,
    ): CardView => ({
      number,
      title: `Card ${String(number)}`,
      stage,
      column: "",
      url: "",
      pullRequest: null,
      closed,
      asks: false,
    });
    const work = {
      cards: [
        card(77, "todo"),
        { ...card(78, "todo"), hint: true },
        card(51, "doing"),
        card(41, "review", true),
        card(9, null),
        card(12, "review"),
        { ...card(14, "backlog"), stuck: true },
        { ...card(15, "backlog"), unfinished: true },
      ],
      problem: null,
      read: null,
      builder: {
        on: true,
        working: {
          number: 51,
          title: "Basket",
          what: "building",
          activity: "Running the checks",
          steps: [],
        },
        also: [],
        activity: null,
        steps: [],
        problem: null,
      },
      coach: { on: false, working: null, also: [], steps: [] },
    } as WorkView;
    const plugs = plugsOf(factory.store);
    const view = factoryView(work, plugs);
    assert.deepEqual(
      view.columns.map((column) => [
        column.id,
        column.cards.map((c) => c.number),
      ]),
      [
        // Handed back with a hint: first.
        ["todo", [78, 77]],
        ["building", [51]],
        ["review", [12]],
        ["done", [41]],
      ],
    );
    // A card in no column (or the Backlog) is an idea: it waits in
    // Explorations, not on the Factory page. A stuck one is not an idea,
    // nor one a hand-off made but did not finish.
    assert.deepEqual(
      boardIdeas(work).map((idea) => idea.number),
      [9],
    );
    assert.deepEqual(view.columns[1]?.cards[0]?.from, {
      exploration: "X-1",
      title: x1.title,
      key: "B",
    });
    assert.equal(view.columns[0]?.cards[1]?.fix, true);
    assert.equal(view.builder.working, "#51 · Basket");
    assert.deepEqual(view.builder.cards, [51]);
    assert.deepEqual(view.builder.now, { 51: "Running the checks" });
    assert.equal(columnOf("#41", work), "Done");
    assert.equal(columnOf("#5", work), null);
    assert.deepEqual(factoryView(null, plugs).connected, false);
    const signals = signalsView(
      factory.store,
      { connected: true, address: null, last: null, next: null, problem: null },
      {
        personas: plugs.personas.all(),
        tests: plugs.tests.now(),
        column: (issue) => columnOf(issue, work),
        sorting: {
          sorting: false,
          at: null,
          groups: [],
          planning: [],
          done: [
            { did: "card", id: "#41", title: "Basket", column: null },
            { did: "added", id: "#41", title: "Basket", column: null },
          ],
          unsorted: [],
          problem: null,
        },
      },
    );
    assert.equal(
      signals.signals.find((s) => s.id === "S-0015")?.workColumn,
      "Done",
    );
    // Done says the column a card it made is in now.
    assert.deepEqual(
      signals.sorting.done.map((one) => one.column),
      ["Done", null],
    );
    const page = await factory.read<FactoryView>("/api/kobble/factory");
    assert.equal(page.connected, false);
  } finally {
    factory.close();
  }
});

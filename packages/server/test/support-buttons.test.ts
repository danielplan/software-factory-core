import assert from "node:assert/strict";
import { cpSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import type { SupportView } from "../src/kobble/support.ts";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import {
  type Button,
  type Press,
  pressButtons,
} from "../src/kobble/support-buttons.ts";
import type { Cards } from "../src/cards/cards.ts";
import { Refused } from "../src/refused.ts";
import {
  detailOf,
  type Shown,
  withShown,
} from "../src/kobble/support-shown.ts";
import { boardButtons } from "../src/extensions/factory/support-board-buttons.ts";
import { healthOf } from "../src/kobble/support-health.ts";
import { OWN_BUTTONS } from "../src/kobble/support-tools.ts";
import { pretendClaude } from "./pretend-claude.ts";
import { kobbleStage } from "./stage.ts";

// Sprocket finds out how the factory is doing, and presses the page's
// buttons for the team: the same routes, with the same refusals
// (decision 0073).

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

test("Sprocket reads how the factory is doing and presses the page's own routes, saying their refusals", async () => {
  const pretend = pretendClaude([
    {
      calls: [
        ["factory_health", {}],
        ["read_board_again", {}],
        ["close_card", { number: 7, why: "done" }],
        ["restart_part", { part: "web" }],
        ["set_card_type", { number: 7, type: "nonsense" }],
        ["dismiss_signal", { id: "S-0002" }],
      ],
      reply: "Looked, and tried.",
    },
  ]);
  const staged = await kobbleStage(pretend.claude);
  const root = staged.session.createCompany({ name: "Acme", about: "" });
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  try {
    await staged.post("/api/kobble/support", {
      text: "The board looks stuck.",
      page: "build",
    });
    for (;;) {
      const view = (await (
        await fetch(`${staged.base}/api/kobble/support`)
      ).json()) as SupportView;
      if (view.writing === null && view.messages.length === 2) break;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    const answers = pretend.answers[0] ?? [];
    assert.equal(answers.length, 6);
    assert.match(answers[0] ?? "", /# How the factory is doing/);
    assert.match(answers[0] ?? "", /Runs Kobble \d/);
    assert.match(answers[0] ?? "", /## Parts/);
    // No board connected here: the routes refuse as they do for the page,
    // and Sprocket hears why instead of a "done".
    assert.equal(
      answers[1],
      "Connect a board first: the builder works its cards.",
    );
    assert.equal(answers[2], answers[1]);
    assert.equal(answers[3], 'There is no part "web".');
    // The tool's input is checked before anything is pressed.
    assert.match(answers[4] ?? "", /Invalid option/);
    // A button that works changes what the page's own button changes.
    assert.equal(answers[5], "Dismissed S-0002.");
    assert.equal(
      new KobbleStore(root).get("signals", "S-0002")?.status,
      "dismissed",
    );
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

test("a button hard to undo tells Sprocket to ask first; one easy to undo, to say it as it does it", () => {
  const stop = OWN_BUTTONS.find((one) => one.name === "stop_part");
  const restart = OWN_BUTTONS.find((one) => one.name === "restart_part");
  assert.ok(stop?.asks);
  assert.match(stop.description, /only once they said yes/);
  assert.equal(restart?.asks, false);
  assert.match(restart.description, /as you do it/);
  // A part's button presses the route at the part's own address.
  assert.equal(
    restart.path?.({ part: "web app" }),
    "/api/parts/web%20app/restart",
  );
});

test("factory_health says the Kobble on disk is not the one running, and what parts, builder and stuck cards say", async () => {
  const state = {
    mode: "factory",
    parts: [
      {
        id: "web",
        name: "Web",
        light: "problem",
        step: "Installing packages",
        problem: { title: "Crashed", text: "Port in use", details: [] },
      },
    ],
    problems: ["The board's token expired."],
    work: {
      cards: [{ column: "In progress" }, { column: "In progress" }],
      problem: null,
      read: "2026-12-12T10:00:00Z",
      signals: { live: true, moves: true, problem: null },
      builder: {
        on: true,
        working: { number: 3, title: "Login", what: "Building" },
        also: [],
        activity: "Running the checks",
        steps: ["Sync with main", "Run the checks"],
        problem: null,
      },
      stuck: [
        {
          number: 9,
          title: "Export",
          since: "yesterday",
          note: "Asked a question",
          heldIn: { folder: "work/copy", clean: false },
        },
      ],
      asking: [{ number: 9, title: "Export" }],
    },
  };
  const press: Press = (route) =>
    route === "GET /api/state"
      ? Promise.resolve(state)
      : Promise.reject(new Error("offline"));
  const said = await healthOf(press, "0.0.1");
  assert.match(said, /0\.0\.1 is installed on disk/);
  assert.match(
    said,
    /`web` Web: problem · Installing packages · problem: Crashed: Port in use/,
  );
  assert.match(said, /The board's token expired/);
  assert.match(said, /"In progress":2/);
  assert.match(said, /Working on: #3 Login: Building/);
  assert.match(said, /Sync with main → Run the checks/);
  assert.match(
    said,
    /#9 Export · since yesterday · Asked a question · branch open by hand in work\/copy \(uncommitted changes\)/,
  );
  assert.match(said, /## Waiting for an answer\n\n- #9 Export/);
  assert.match(said, /cannot be read: Error: offline/);

  const setup = await healthOf(() => Promise.resolve({ mode: "setup" }), null);
  assert.match(setup, /Still being set up/);
  const idle = await healthOf(
    (route) =>
      Promise.resolve(
        route === "GET /api/state"
          ? { ...state, parts: [], problems: [], work: null }
          : {},
      ),
    null,
  );
  assert.match(idle, /## Parts\n\n\(none\)/);
  assert.match(idle, /No board connected/);
});

// A board that only knows the titles of its cards.
const tracked = (show: (number: number) => Promise<{ title: string }>) => () =>
  ({ show }) as unknown as Cards;

test("a paused card is shown with its title; a card whose title cannot be read still is", async () => {
  const pause = boardButtons(
    tracked((number) =>
      number === 87
        ? Promise.resolve({ title: "Checkout redesign" })
        : Promise.reject(new Error("Gone.")),
    ),
  ).find((one) => one.name === "pause_card") as Button;
  assert.deepEqual(await pause.shown?.({ pausing: true }, { number: 87 }), {
    kind: "paused",
    number: 87,
    detail: "Checkout redesign",
  });
  assert.deepEqual(await pause.shown?.({ pausing: false }, { number: 5 }), {
    kind: "paused",
    number: 5,
    detail: "",
  });
  // Only a button that is worth a card has one.
  const resume = boardButtons(() => {
    throw new Error("Not read.");
  }).find((one) => one.name === "resume_card");
  assert.equal(resume?.shown, undefined);
});

test("what Sprocket did is written under its answer as a block for each, a few words on one line", () => {
  assert.equal(withShown("Done.", []), "Done.");
  assert.equal(
    withShown("Done.", [
      { kind: "signal", id: "S-0212", detail: "Export button hidden" },
      { kind: "paused", number: 87, detail: "Checkout\n`redesign`" },
    ]),
    "Done.\n\n```did\nkind: signal\nid: S-0212\ndetail: Export button hidden\n```\n\n```did\nkind: paused\nnumber: 87\ndetail: Checkout redesign\n```",
  );
  // No words of its own: the cards stand alone.
  assert.match(
    withShown("", [{ kind: "paused", number: 1, detail: "x" }]),
    /^```did/,
  );
  assert.ok(detailOf("word ".repeat(40)).length <= 60);
});

test("a card is shown only once the press worked", async () => {
  const handlers = new Map<string, (args: unknown) => Promise<unknown>>();
  const server = {
    registerTool: (
      name: string,
      _meta: unknown,
      run: (args: unknown) => Promise<unknown>,
    ) => handlers.set(name, run),
  } as unknown as McpServer;
  const shown: Shown[] = [];
  let works = false;
  const pause = boardButtons(
    tracked(() => Promise.resolve({ title: "Login" })),
  ).filter((one) => one.name === "pause_card");
  pressButtons(
    server,
    pause,
    () =>
      works
        ? Promise.resolve({})
        : Promise.reject(new Refused("Not building.")),
    () => undefined,
    (card) => shown.push(card),
  );
  await handlers.get("pause_card")?.({ number: 3 });
  assert.deepEqual(shown, []);
  works = true;
  await handlers.get("pause_card")?.({ number: 3 });
  assert.deepEqual(shown, [{ kind: "paused", number: 3, detail: "Login" }]);
});

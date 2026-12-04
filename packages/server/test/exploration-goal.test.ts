import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { LoggedStore } from "../src/kobble/logged-store.ts";
import { UsageLog } from "../src/kobble/usage-log.ts";
import {
  boardText,
  completed,
  withoutThing,
} from "../src/extensions/explorations/board-things.ts";
import { cardSpec, cardText } from "../src/extensions/explorations/card.ts";
import { expertPrompt } from "../src/extensions/explorations/expert-prompt.ts";
import { goalTools, setGoal } from "../src/extensions/explorations/goals.ts";
import { turnPrompt } from "../src/extensions/explorations/turn-prompt.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The goal first: Doodle asks what should be better before it reads, draws
// or offers choices, keeps it on the Goal card beside the problem in the
// person's words (open until agreed), weighs requests against it and
// pushes back; the Expert only punches holes, against the agreed goal. The
// builder's time comes up only at hand-off.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

function factory() {
  const project = mkdtempSync(join(tmpdir(), "goal-"));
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

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

test("the goal is asked, said and agreed in the person's words; every step is in the usage log, a push-back too", () => {
  const { project, root } = factory();
  const folder = join(project, "log");
  const store = new LoggedStore(root, project, new UsageLog(folder));
  const id = "X-2";
  setGoal(store, id, { asked: "Who should notice what, and when?" });
  assert.deepEqual(store.get("explorations", id)?.goal, {
    text: "",
    agreed: false,
    asked: "Who should notice what, and when?",
  });
  assert.throws(
    () => setGoal(store, id, { agreed: true }),
    /only once it is said/,
  );
  setGoal(store, id, { text: "Noah pays without a second email" });
  setGoal(store, id, { agreed: true });
  assert.deepEqual(store.get("explorations", id)?.goal, {
    text: "Noah pays without a second email",
    agreed: true,
  });
  // New words without agreed are open again.
  setGoal(store, id, { text: "Noah pays in one step" });
  assert.equal(store.get("explorations", id)?.goal?.agreed, false);
  const tools = goalTools({
    store: () => store,
    id,
    onChange: () => undefined,
    look: () => "board",
  });
  assert.equal(tools.setGoal({ agreed: true }), "board");
  assert.match(
    tools.pushBack({ asked: "A blue button", better: "One page to pay" }),
    /let them decide/,
  );
  const events = lines(folder).filter((one) =>
    /^(goal|pushback)/.test(String(one.event)),
  );
  assert.deepEqual(
    events.map((one) => one.event),
    [
      "goal-asked",
      "goal-changed",
      "goal-agreed",
      "goal-changed",
      "goal-agreed",
      "pushback-given",
    ],
  );
  assert.equal(events.at(-1)?.better, "One page to pay");
  assert.match(String(events.at(-1)?.goal), /^agreed: Noah pays in one step/);
});

test("the Goal card sits beside the problem on every board, open until agreed, and stays", () => {
  const { root } = factory();
  const store = new KobbleStore(root);
  const exploration = store.get("explorations", "X-2");
  assert.ok(exploration);
  const board = completed(exploration, store.board("X-2"));
  assert.deepEqual(
    board.things.slice(0, 2).map((one) => one.kind),
    ["problem", "goal"],
  );
  assert.match(
    boardText(exploration, board),
    /- goal \(goal\): OPEN, not asked yet/,
  );
  assert.match(
    boardText(
      { ...exploration, goal: { text: "", agreed: false, asked: "Who?" } },
      board,
    ),
    /goal \(goal\): OPEN, not said yet; Doodle asked: “Who\?”/,
  );
  assert.match(
    boardText(
      { ...exploration, goal: { text: "Fewer calls", agreed: true } },
      board,
    ),
    /goal \(goal\): agreed: Fewer calls/,
  );
  assert.throws(() => withoutThing(board, "goal"), /goal stays/);
});

test("Doodle is told to settle an open goal first, and to weigh requests against an agreed one", () => {
  const { root } = factory();
  const store = new KobbleStore(root);
  const since = { did: [], tinker: [], expert: [] };
  const open = turnPrompt(
    store,
    "X-2",
    "Show the data on the main page",
    since,
    [],
  );
  assert.match(open, /The goal is still open/);
  assert.match(
    open,
    /before you read the product's code, draw or offer choices/,
  );
  assert.match(open, /Never write your guess as the goal/);
  setGoal(store, "X-2", { text: "Fewer calls", agreed: true });
  const agreed = turnPrompt(store, "X-2", "Make it blue", since, []);
  assert.match(agreed, /The goal is agreed: weigh/);
  assert.match(agreed, /push_back/);
  assert.match(agreed, /Small changes need no goal questions/);
});

test("Doodle's guide: goal first, Goal card, push-back, options weighed against the goal, the estimate only at hand-off", () => {
  const coach = guide("exploration-coach.md");
  assert.match(coach, /## The goal first/);
  assert.match(coach, /your first answer\s+asks about the goal/);
  assert.match(coach, /`set_goal`/);
  assert.match(coach, /Never\s+write a goal they did not say/);
  assert.match(coach, /\*\*Push back\.\*\*/);
  assert.match(coach, /`push_back`/);
  assert.match(coach, /Serves\s+the goal/);
  assert.match(coach, /\*\*Keep it light\.\*\*/);
  // No more guessing the goal on Doodle's own.
  assert.doesNotMatch(coach, /I think you want this so that/);
  assert.doesNotMatch(coach, /Do not interview them first/);
  // The builder's time only at the end.
  assert.match(coach, /The estimate comes at the end, once/);
  assert.doesNotMatch(coach, /Once the card takes shape, read `past_builds`/);
  assert.match(cardText(null), /never talk about the builder's time or limit/);
});

test("the Expert only punches holes: no goal questions, the plan held against the agreed goal", () => {
  const expert = guide("expert.md");
  assert.match(expert, /Your job is to punch holes in the plan/);
  assert.match(expert, /never ask what they want to achieve/);
  assert.doesNotMatch(expert, /Say back what they want to achieve/);
  assert.match(expert, /this does not reach the goal because/);
  const { root, project } = factory();
  const store = new KobbleStore(root);
  setGoal(store, "X-2", { text: "Noah pays in one step", agreed: true });
  const prompt = expertPrompt({ store: () => store, root, project }, "X-2", {
    kind: "handoff",
  });
  assert.match(prompt, /## The goal \(Doodle settles it/);
  assert.match(prompt, /never ask about it\)\nagreed: Noah pays in one step/);
});

test("the spec the builder gets opens with the goal", () => {
  const card = {
    product: [{ id: "l-1", text: "One page", agreed: true }],
    uiux: [],
    tech: [],
    testing: [],
  };
  assert.match(
    cardSpec(card, undefined, { text: "Fewer calls", agreed: true }),
    /^### Goal\n- Fewer calls\n\n### Product/,
  );
  assert.match(
    cardSpec(card, undefined, { text: "Fewer calls", agreed: false }),
    /- _Proposed:_ Fewer calls/,
  );
  assert.match(cardSpec(card), /^### Product/);
});

test("Doodle keeps the goal with its tool; a person writes it on the card, agreed, and Doodle hears it", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["set_goal", { asked: "What should be better, for whom?" }]],
      reply: "What should be better, and for whom?",
    },
    {
      calls: [["look_at_board", {}]],
      reply: "Got it.",
    },
  ]);
  try {
    assert.equal((await factory.press("/start", { id: "X-3" })).status, 200);
    const started = await factory.settled("X-3");
    assert.deepEqual(started.exploration.goal, {
      text: "",
      agreed: false,
      asked: "What should be better, for whom?",
    });
    assert.ok(started.board.things.some((one) => one.kind === "goal"));
    const refused = await factory.press("/goal", { id: "X-3" });
    assert.equal(refused.status, 409);
    const written = await factory.press("/goal", {
      id: "X-3",
      text: " Noah sees the order worked ",
    });
    assert.equal(written.status, 200);
    const page = await factory.page("X-3");
    assert.deepEqual(page.exploration.goal, {
      text: "Noah sees the order worked",
      agreed: true,
    });
    await factory.press("/say", { id: "X-3", text: "Go on" });
    await factory.settled("X-3");
    const told = factory.seen.at(-1)?.prompt ?? "";
    assert.match(
      told,
      /wrote the goal themselves: “Noah sees the order worked”/,
    );
  } finally {
    factory.close();
  }
});

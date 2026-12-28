import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Cards } from "../src/cards/cards.ts";
import { CheckCosts } from "../src/extensions/factory/builder/check-costs.ts";
import {
  costsFact,
  fileHeavy,
} from "../src/extensions/factory/builder/heavy-check.ts";
import { pretendClaude, project, settled, setUp } from "./builder-stage.ts";
import { cardFour } from "./card-four.ts";
import { isBuild } from "./step-prompts.ts";

// What each check costs: Bolt knows it, repairs what its card made heavier,
// and a check that is heavy without the card gets a card in To do.

const GB = 1024 ** 3;
const MINUTE = 60_000;

const cost = (memory: number, cpu = 5) => ({
  memory: memory * GB,
  cpu: cpu * MINUTE,
  largest: [{ name: "node eslint", memory: memory * GB }],
});

const newFile = () =>
  join(mkdtempSync(join(tmpdir(), "costs-")), "check-costs.json");

function stage(total = 32) {
  const file = newFile();
  let at = Date.parse("2026-12-28T12:00:00Z");
  const costsOf = (card: number) =>
    new CheckCosts({ file, card, now: () => new Date(at), total: total * GB });
  const weigh = (card: number, memory: number, cpu = 5, full?: string) => {
    const said = costsOf(card).weigh([
      {
        name: "App",
        folder: "/app",
        command: "npm test",
        ok: true,
        output: "",
        ms: 3 * MINUTE,
        cost: cost(memory, cpu),
        ...(full ? { full } : {}),
      },
    ]);
    return { heavier: said.heavier.length, heavy: said.heavy.length };
  };
  const later = (days: number) => {
    at += days * 24 * 60 * MINUTE;
  };
  return { file, costsOf, weigh, later };
}

const NOTHING = { heavier: 0, heavy: 0 };

test("a check the card made heavier goes back once, by memory or by processor time", () => {
  const { weigh } = stage();
  for (const card of [1, 2]) assert.deepEqual(weigh(card, 4), NOTHING);
  assert.deepEqual(weigh(3, 9), NOTHING, "not enough runs to know");
  assert.deepEqual(weigh(3, 4), NOTHING);
  for (const card of [4, 5]) weigh(card, 4);
  assert.deepEqual(weigh(6, 5), NOTHING, "a little more is no change");
  assert.deepEqual(weigh(7, 9), { heavier: 1, heavy: 0 });
  assert.deepEqual(weigh(7, 9), NOTHING, "asked once a card");
  assert.deepEqual(weigh(7, 4), NOTHING, "repaired");
  assert.deepEqual(weigh(8, 4, 15), { heavier: 1, heavy: 0 });
});

test("heavier on another card too: it is not this card's, so it gets its own", () => {
  const { weigh } = stage();
  for (const card of [1, 2, 3, 4]) weigh(card, 4);
  assert.deepEqual(weigh(5, 9), { heavier: 1, heavy: 0 });
  assert.deepEqual(weigh(6, 9), { heavier: 0, heavy: 1 });
  assert.deepEqual(weigh(7, 9), NOTHING, "filed already");
});

test("more than half the computer's memory is heavy from the first run, once", () => {
  const { weigh } = stage(16);
  assert.deepEqual(weigh(1, 9), { heavier: 0, heavy: 1 });
  assert.deepEqual(weigh(2, 9), NOTHING);
  assert.deepEqual(weigh(3, 4), NOTHING, "repaired");
  assert.deepEqual(weigh(4, 9), { heavier: 0, heavy: 1 }, "back again");
});

test("a run of only what failed does not count, and an old check is forgotten", () => {
  const { weigh, costsOf, later } = stage();
  weigh(1, 1, 5, "npm test");
  assert.deepEqual(costsOf(1).usual(), []);
  weigh(1, 4);
  assert.equal(costsOf(1).usual().length, 1);
  later(31);
  costsOf(2).weigh([]);
  assert.deepEqual(costsOf(1).usual(), []);
});

test("Bolt is told what the checks usually cost", () => {
  const { weigh, costsOf } = stage();
  assert.equal(costsFact(costsOf(1)), "");
  assert.equal(costsFact(undefined), "");
  for (const card of [1, 2, 3]) weigh(card, 4);
  assert.match(
    costsFact(costsOf(4)),
    /- App: 3\.0 min, at most 4\.0 GB of memory and 5\.0 min of processor time \(`node eslint` 4\.0 GB\)/,
  );
});

test("a heavy check's card goes to To do, one while it is open", async () => {
  const made: { title: string; closed: boolean; stage: string }[] = [];
  const cards = {
    list: () => Promise.resolve(made),
    create: (title: string, _text: string, to: string) => {
      made.push({ title, closed: false, stage: to });
      return Promise.resolve({ number: made.length });
    },
  } as unknown as Cards;
  const run = { ...cost(20), card: 7, at: "", ms: 1 };
  const heavy = [{ check: "App", run, usual: null }];
  await fileHeavy(cards, heavy, () => undefined);
  await fileHeavy(cards, heavy, () => undefined);
  assert.deepEqual(made, [
    { title: "Heavy check: App", closed: false, stage: "todo" },
  ]);
});

const HEAVIER = "made a check clearly heavier";

// The runs of three other cards, then card 4 built with a check that costs
// `memory` each time it runs.
async function building(memory: number[], changes = true) {
  const { copy } = await project();
  const { kept } = cardFour();
  const costs = newFile();
  const runs = [1, 2, 3].map((card) => ({
    ...cost(4),
    card,
    at: new Date(0).toISOString(),
    ms: 1,
  }));
  writeFileSync(costs, JSON.stringify({ checks: { App: { runs } } }));
  const { claude, prompts } = pretendClaude(({ cwd, prompt }) => {
    const repairs = prompt.includes(HEAVIER);
    if (isBuild(prompt) || (repairs && changes))
      writeFileSync(join(cwd, "app", "FOUR.md"), repairs ? "light" : "four");
    return "Built.\nSTATUS: done";
  });
  let checks = 0;
  const { work } = setUp(kept, claude, copy, [], 1, {
    costs,
    now: () => new Date(0),
    shell: (_, command) => {
      if (command === "npm ci")
        return Promise.resolve({ ok: true, output: "" });
      const held = memory[checks] ?? 4;
      checks += 1;
      return Promise.resolve({ ok: true, output: "", cost: cost(held) });
    },
  });
  work.switch("build", true, "by the test");
  await settled(work);
  return {
    prompts,
    checks,
    stage: kept.get(4)?.stage,
    lighter: prompts.filter((one) => one.includes(HEAVIER)),
  };
}

test("a card that makes a check heavier: Bolt repairs it, it is checked again, and the card goes on", async () => {
  const card = await building([9, 4]);
  assert.equal(card.lighter.length, 1);
  assert.match(card.lighter[0] ?? "", /9\.0 GB of memory.*Usually 4\.0 GB/);
  assert.equal(card.checks, 2);
  assert.equal(card.stage, "review");
  const build = card.prompts.find(isBuild) ?? "";
  assert.match(build, /## What the checks cost on this computer/);
});

test("still heavy after that: the card goes on all the same", async () => {
  const card = await building([9, 9]);
  assert.equal(card.lighter.length, 1);
  assert.equal(card.stage, "review");
});

test("Bolt leaves it as it is: nothing is checked again, and the card goes on", async () => {
  const card = await building([9], false);
  assert.equal(card.lighter.length, 1);
  assert.equal(card.checks, 1);
  assert.equal(card.stage, "review");
});

test("a card with the usual costs is not asked anything", async () => {
  const card = await building([4]);
  assert.equal(card.lighter.length, 0);
  assert.equal(card.checks, 1);
  assert.equal(card.stage, "review");
});

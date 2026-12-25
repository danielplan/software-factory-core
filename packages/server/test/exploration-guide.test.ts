import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's guide is one short file (card #466): how a team really thinks an
// idea through. The rules the tools enforce are not said twice in it.

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

test("the Expert asks where each piece's content comes from and whether it fits every business, in no more words than before", () => {
  const expert = guide("expert.md");
  assert.match(expert, /where each one's content comes\s+from/);
  assert.match(
    expert,
    /fit every business the product is for \(one without sales, a new one with\s+no data\), not only this one/,
  );
  const words = expert.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 1533, `${String(words)} words`);
});

// Voice rules ride on the turn prompt of a spoken message only.

test("a spoken message carries the voice rules to Doodle, a typed one does not", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "Typed." },
    { calls: [], reply: "Spoken." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Typed words" });
    await factory.settled("X-3");
    await factory.press("/say", {
      id: "X-3",
      text: "Spoken words",
      spokenIn: "en",
    });
    await factory.settled("X-3");
    const [typed, spoken] = factory.seen.slice(-2);
    assert.doesNotMatch(typed?.prompt ?? "", /Speak first, then draw/);
    assert.match(spoken?.prompt ?? "", /Speak first, then draw/);
  } finally {
    await factory.close();
  }
});

test("the Expert checks whether the concept holds together, against the idea", () => {
  const expert = guide("expert.md");
  assert.match(
    expert,
    /\*\*product\*\*: does the concept hold together and make sense: rules that\s+clash, numbers that don't add up, cases the concept has no answer for,\s+pieces that are more than this change needs/,
  );
  assert.doesNotMatch(expert, /problem/i);
  assert.doesNotMatch(expert, /worth it/);
  assert.doesNotMatch(expert, /needed rather than asked for/);
  assert.match(
    expert,
    /the idea, the personas, what was heard, the story on the board/,
  );
});

// A prototype is never a condition for a hand-off (card #460): small
// screens go from the plan and the sketch, several unchosen ones are asked
// about once.

// Card #465: a command the permissions refuse for naming the product's folder,
// and a command that starts with a folder change, cost Doodle a step.

// Card #609: Doodle walks a feature through as journeys, digs from each step,
// plans an Install offer for a missing tool, and checks the plan is ready
// before the summary of what the team gets. It lives in a guide of its own
// (exploration-journeys.md), read at every turn with the main one, which may
// not grow.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { doodleGuides } from "../src/extensions/explorations/turn-prompt.ts";

// Card #621: when the how changes the result, Doodle opens up technical ways
// beside the ways a person sees, can try each on the same input, and hands
// the pick and its try over as proof. It is a rule in a guide of its own
// (the main one is over its limit and may not grow).

const guide = (name: string) =>
  readFileSync(join(guidesFolder, name), "utf8").replace(/\s+/g, " ");

test("Doodle reads the technical ways guide at every turn, in under 400 words", () => {
  const raw = readFileSync(
    join(guidesFolder, "exploration-technical-ways.md"),
    "utf8",
  );
  assert.ok(doodleGuides().includes(raw));
  const words = raw.split(/\s+/).filter(Boolean).length;
  assert.ok(words < 400, `${String(words)} words`);
  assert.ok(raw.split("\n").every((line) => line.length <= 300));
});

test("technical ways open up only when the how changes the result, as logic sketches with trade-offs, picked on their own", () => {
  const text = guide("exploration-technical-ways.md");
  assert.match(text, /Only when the how changes the result/);
  assert.match(text, /On a plain screen feature, draw none/);
  assert.match(text, /without being asked/);
  assert.match(text, /two to four \*\*technical ways\*\* as logic sketches/);
  assert.match(text, /`technical: true`/);
  assert.match(text, /the pipeline, the data model, where the AI sits/);
  assert.match(text, /never code/);
  assert.match(text, /a pick never takes the other set off the board/);
  assert.match(
    text,
    /call the Expert once \(`call_expert`\) to weigh each way/,
  );
  assert.match(text, /The code inside stays the builder's/);
});

test("a try is built in the copy, on the same input, never touches the live data, and shows side by side with numbers", () => {
  const text = guide("exploration-technical-ways.md");
  assert.match(text, /One small try per way/);
  assert.match(text, /in the exploration's copy .* and nowhere else/);
  assert.match(text, /never changes the live product's data/);
  assert.match(text, /The same input for all/);
  assert.match(
    text,
    /Real material from the product only where the team agrees/,
  );
  assert.match(text, /otherwise the made-up world's data/);
  assert.match(text, /a column per way, a few numbers on top/);
  assert.match(text, /ask for a mix: it is tried as a new way/);
});

test("the picked way and its try result go on the plan as proof", () => {
  const text = guide("exploration-technical-ways.md");
  assert.match(text, /picked technical way goes on the plan's Tech line/);
  assert.match(text, /with its try result as proof: the input, the numbers/);
});

test("the main guide points to technical ways without growing", () => {
  const coach = guide("exploration-coach.md");
  assert.match(coach, /When the how changes the result, the team picks it too/);
  const words = readFileSync(join(guidesFolder, "exploration-coach.md"), "utf8")
    .split(/\s+/)
    .filter(Boolean).length;
  assert.ok(words <= 1376, `${String(words)} words`);
});

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  namesALetter,
  ruleOf,
} from "../src/extensions/explorations/expert-rules.ts";
import { pointProblem } from "../src/extensions/explorations/expert-prompt.ts";

// What the Expert's points rest on: an established principle, an example
// rule from its rulebooks (named by id) or one it brings with its words and
// a page to read it up; a prototype is never named by its letter.

const FITTS = {
  name: "Fitts's law",
  says: "Big, close targets are faster to hit.",
  link: "https://www.nngroup.com/articles/fitts-law/",
};

test("a principle counts with its name, its words and a page to read it up", () => {
  assert.deepEqual(ruleOf(FITTS), { id: "Fitts's law", ...FITTS });
  assert.equal(ruleOf("my taste"), null);
  assert.equal(ruleOf(null), null);
  assert.equal(ruleOf({ ...FITTS, link: "" }), null);
  assert.equal(ruleOf({ ...FITTS, link: "nngroup.com" }), null);
  assert.equal(ruleOf({ ...FITTS, says: "" }), null);
});

test("a prototype's letter is caught, a sentence's first word is not", () => {
  assert.ok(namesALetter("Once the earliest is full, A keeps opening on it"));
  assert.ok(namesALetter("In prototype B the band is red"));
  assert.ok(namesALetter("Der Prototyp A öffnet"));
  assert.equal(namesALetter("The idea a team had"), false);
  assert.equal(namesALetter("A full time shows grey. A tap opens it."), false);
  assert.equal(
    namesALetter(
      "When the owner opens the prototype, the booking page shows 10:00",
    ),
    false,
  );
});

const said = (point: object) =>
  `\`\`\`json\n${JSON.stringify({ point, smaller: [] })}\n\`\`\``;
const GOOD = {
  area: "product",
  what: "When the earliest time is full, the booking page still opens on it.",
  todo: "Open on the earliest time still free.",
  why: "Most people want the earliest time.",
  steps: [
    "Mia opens the booking page at 8:30.",
    "In the sample data 9:00 is full and 10:00 free.",
    "The page opens on 9:00.",
  ],
  rule: FITTS,
};

test("a point without a principle, or with a letter, is sent back", () => {
  assert.equal(pointProblem(said(GOOD)), null);
  assert.match(
    pointProblem(said({ ...GOOD, rule: "taste" })) ?? "",
    /`rule` must name the established principle/,
  );
  assert.match(
    pointProblem(
      said({ ...GOOD, what: "Once full, A keeps opening on it." }),
    ) ?? "",
    /never name a prototype by its letter/,
  );
});

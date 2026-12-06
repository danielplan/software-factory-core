import assert from "node:assert/strict";
import { test } from "node:test";

import {
  allRules,
  namesALetter,
  ruleOf,
  rulesOf,
} from "../src/extensions/explorations/expert-rules.ts";
import { pointProblem } from "../src/extensions/explorations/expert-prompt.ts";

// What the Expert's points rest on: an established principle, an example
// rule from its rulebooks (named by id) or one it brings with its words and
// a page to read it up; a prototype is never named by its letter.

test("a rulebook's rules are read with their name, words and source", () => {
  const rules = rulesOf(`# Rules

Some source: <https://example.org/all>

- \`R1\` **First rule.** It holds. <https://example.org/one>
  Check: does it?
- \`R2\` **Second rule.** It holds too,
  over two lines. Check: really?

## Other

- \`R3\` **Third.** No link here.
`);
  assert.deepEqual(rules, [
    {
      id: "R1",
      name: "First rule",
      says: "It holds.",
      link: "https://example.org/one",
    },
    {
      id: "R2",
      name: "Second rule",
      says: "It holds too, over two lines.",
      link: "https://example.org/all",
    },
    { id: "R3", name: "Third", says: "No link here." },
  ]);
});

test("every area has example rules, found by id or name in any case", () => {
  const rules = allRules();
  for (const id of [
    "Nielsen H5",
    "WCAG 1.4.3",
    "Situation not covered",
    "Reuse what exists",
    "One-way door",
  ])
    assert.ok(ruleOf(rules, id), id);
  assert.equal(ruleOf(rules, "`nielsen h5`")?.name, "Error prevention");
  assert.equal(ruleOf(rules, { name: "Error prevention" })?.id, "Nielsen H5");
  assert.equal(ruleOf(rules, null), null);
});

test("a principle outside the rulebooks counts with its words and a page to read it up", () => {
  const rules = allRules();
  const fitts = {
    name: "Fitts's law",
    says: "Big, close targets are faster to hit.",
    link: "https://www.nngroup.com/articles/fitts-law/",
  };
  assert.deepEqual(ruleOf(rules, fitts), { id: "Fitts's law", ...fitts });
  assert.equal(ruleOf(rules, "my taste"), null);
  assert.equal(ruleOf(rules, { ...fitts, link: "" }), null);
  assert.equal(ruleOf(rules, { ...fitts, link: "nngroup.com" }), null);
  assert.equal(ruleOf(rules, { ...fitts, says: "" }), null);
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
  rule: "Situation not covered",
};

test("a point without a principle, without its example in steps, or with a letter is sent back", () => {
  assert.equal(pointProblem(said(GOOD)), null);
  assert.match(
    pointProblem(said({ ...GOOD, rule: "taste" })) ?? "",
    /`rule` must name the established principle/,
  );
  assert.match(
    pointProblem(said({ ...GOOD, steps: ["One step."] })) ?? "",
    /`steps` must tell what happens/,
  );
  assert.match(
    pointProblem(
      said({ ...GOOD, what: "Once full, A keeps opening on it." }),
    ) ?? "",
    /never name a prototype by its letter/,
  );
});

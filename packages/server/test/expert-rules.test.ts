import assert from "node:assert/strict";
import { test } from "node:test";

import { namesALetter } from "../src/extensions/explorations/expert-rules.ts";
import { reviewProblem } from "../src/extensions/explorations/expert-review.ts";

// A finding of the Expert's never names a prototype by its letter.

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

const said = (finding: object) =>
  `\`\`\`json\n${JSON.stringify({ findings: [finding] })}\n\`\`\``;
const GOOD = {
  kind: "product",
  title: "A full time opens first",
  what: "When the earliest time is full, the booking page still opens on it.",
  todo: "I'd open it on the earliest time still free.",
  bolt: "Which time the booking page opens on is open.",
};
const ALONG = { kind: "along" as const, about: ["a drawing changed"] };

test("a finding with a letter is sent back, one without is not", () => {
  assert.equal(reviewProblem(said(GOOD), ALONG), null);
  assert.match(
    reviewProblem(
      said({ ...GOOD, what: "Once full, A keeps opening on it." }),
      ALONG,
    ) ?? "",
    /never name a prototype by its letter/,
  );
});

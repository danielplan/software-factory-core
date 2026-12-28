import assert from "node:assert/strict";
import { test } from "node:test";

import { heardWords } from "../src/extensions/explorations/board/heard-words.ts";
import { whyTarget } from "../src/extensions/explorations/expert/why-target.ts";
import { namesDoodle } from "../src/extensions/explorations/who-spoke.ts";

// The parts of an exploration read as a short talk: whose name stands over a
// message, what we heard without its signs, and where a link in a why leads.

test("Doodle's name stands over a message only when somebody else spoke before", () => {
  const talk = ["kobold", "kobold", "you", "kobold", "expert", "tinker"].map(
    (from) => ({ from }),
  );
  assert.deepEqual(
    talk.map((_, at) => namesDoodle(talk, at)),
    [true, false, false, true, false, true],
  );
});

test("what we heard never shows the signs its source left in it", () => {
  assert.equal(
    heardWords(
      "It fails. <sub>Sent by a tool</sub> <!-- id 4 -->\n\n\n\n<b>Again</b>, 3 < 4",
    ),
    "It fails.  \n\nAgain, 3 < 4",
  );
});

test("a link in a why leads to a card, a ticket, a docs page or the web, else nowhere", () => {
  assert.deepEqual(
    [
      "card:card-3",
      "ticket:#12",
      "docs/features/a.md",
      "https://example.test/x",
      "docs/../secret.md",
      "javascript:alert(1)",
    ].map(whyTarget),
    [
      { kind: "card", thing: "card-3" },
      { kind: "ticket", number: 12 },
      { kind: "doc", path: "features/a" },
      { kind: "web", href: "https://example.test/x" },
      { kind: "none" },
      { kind: "none" },
    ],
  );
});

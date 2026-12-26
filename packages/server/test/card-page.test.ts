// What Kobble reads from an agent's page and question, and nothing else.

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readQuestion } from "../src/extensions/factory/builder/ask.ts";
import {
  provenOf,
  someProven,
  readPage,
} from "../src/extensions/factory/builder/page.ts";

const PAGE = `# The sidebar is calm

A kobold at work has a green dot.

![Two at work](issue-7-two.png)

- [x] The dot shows

  Press **Try it**.

  ![The dot](issue-7-dot.png)

- [ ] It also works on a phone

  I had no phone.

\`\`\`
- [ ] an example, not a line
\`\`\`
`;

describe("a card's page", () => {
  it("reads its title, its words and its ticks", () => {
    const page = readPage(PAGE);
    assert.equal(page.title, "The sidebar is calm");
    assert.match(page.intro, /^A kobold at work/);
    assert.deepEqual(
      page.lines.map(({ ok, text }) => [ok, text]),
      [
        [true, "The dot shows"],
        [false, "It also works on a phone"],
      ],
    );
    assert.equal(
      page.lines[0]?.body,
      "Press **Try it**.\n\n![The dot](issue-7-dot.png)",
    );
    assert.match(page.after, /an example, not a line/);
  });

  it("says how much is open, and nothing at all without ticks", () => {
    assert.deepEqual(provenOf(readPage(PAGE)), {
      total: 2,
      open: ["It also works on a phone"],
    });
    assert.equal(someProven(readPage(PAGE)), true);
    assert.equal(someProven(readPage("- [ ] Yes\n- [ ] Also")), false);
    for (const text of ["", "It works, I looked.", "- a list\n- [?] odd"]) {
      assert.equal(provenOf(readPage(text)), null, text);
      assert.equal(someProven(readPage(text)), false, text);
    }
  });
});

describe("a question", () => {
  it("reads the question, why, the answers and what is longer", () => {
    const asked = readQuestion(
      `Two promises aren't true yet. Fix both?

Problems do not reach the makers.

**Checking.** More words.

1. Fix both

   Makers hear of it.

2. Only change the words
   The card then says so.

3. Leave it: the card keeps saying it`,
      "decide",
    );
    assert.equal(asked.question, "Two promises aren't true yet. Fix both?");
    assert.equal(asked.where, "Problems do not reach the makers.");
    assert.equal(asked.more, "**Checking.** More words.");
    assert.deepEqual(asked.answers, [
      { key: "A", answer: "Fix both", means: "Makers hear of it." },
      {
        key: "B",
        answer: "Only change the words",
        means: "The card then says so.",
      },
      { key: "C", answer: "Leave it", means: "the card keeps saying it" },
    ]);
    assert.equal(asked.suggested, "A");
  });

  it("needs no answers", () => {
    const asked = readQuestion("Which key is it?", "need");
    assert.equal(asked.question, "Which key is it?");
    assert.deepEqual(asked.answers, []);
    assert.equal(asked.suggested, null);
    assert.equal(asked.kind, "need");
  });
});

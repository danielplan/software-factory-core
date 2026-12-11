import assert from "node:assert/strict";
import { test } from "node:test";

import { explorationsFactory } from "./explorations-factory.ts";

// Concept cards: the first time an idea comes up the team may not know,
// Doodle puts a short card on the board (what it does, what it means here),
// and other explorations' turns hear it was explained, so it is not again.

test("a concept card goes on the board, and other explorations hear it was explained", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "explain_concept",
          {
            title: " Hash ",
            what: "A fingerprint of the file: the same file always gives the same one.",
            here: "We can tell when a guest uploads the same receipt twice.",
            from: "idea",
          },
        ],
      ],
      reply: "I put what a hash is on the board.",
    },
    { calls: [], reply: "Shall we look at the second way?" },
  ]);
  try {
    assert.equal((await factory.press("/start", { id: "X-3" })).status, 200);
    const started = await factory.settled("X-3");
    const concept = started.board.things.find((t) => t.kind === "concept");
    assert.ok(concept?.kind === "concept");
    assert.equal(concept.id, "concept-1");
    assert.equal(concept.title, "Hash");
    assert.match(concept.here, /same receipt twice/);
    assert.ok(
      started.board.links.some(
        (l) => l.from === "idea" && l.to === "concept-1",
      ),
    );
    await factory.press("/say", { id: "X-2", text: "How do we spot doubles?" });
    await factory.settled("X-2");
    const asked = factory.seen.at(-1)?.prompt ?? "";
    assert.match(
      asked,
      /Concepts already explained in other explorations, not to explain again: Hash \(X-3\)\./,
    );
  } finally {
    await factory.close();
  }
});

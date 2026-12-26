import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";

// An exploration from the board to the board: the owner hands X-1 off, in the
// environment, through the real route. Its card is made on Acme's own board
// with what was agreed (the question, the prototype's branch, the persona
// test), and the exploration says which card it became.

test("handing off an exploration makes its card on Acme's board and keeps what was agreed", async () => {
  const env = await inEnvironment();
  try {
    // Here the Expert cannot read the plan: it says so, the next press sends.
    await env.press("/api/kobble/explorations/hand-off", { id: "X-1" });
    const handed = await env.press("/api/kobble/explorations/hand-off", {
      id: "X-1",
    });
    assert.equal(handed.status, 200, JSON.stringify(handed.body));
    assert.equal(handed.body.issue, 57);

    const card = env.store.get("cards", "57");
    assert.ok(card);
    assert.equal(card.stage, "todo");
    assert.match(card.body, /How does the basket wait until they pay\?/);
    assert.match(card.body, /proto\/X-1-b/);
    assert.match(card.body, /Persona test T-0003: 3 of 3 steps as expected/);

    const x1 = env.store.get("explorations", "X-1");
    assert.equal(x1?.status, "handed-off");
    assert.equal(x1.work, 57);
    assert.match(
      readFileSync(
        join(env.store.root, "explorations", "X-1", "handoff.md"),
        "utf8",
      ),
      /Handed off as #57\./,
    );
    const shown = await env.read<{ title: string; column: string }>(
      "/api/kobble/factory/card?number=57",
    );
    assert.equal(shown.column, "To do");
  } finally {
    await env.close();
  }
});

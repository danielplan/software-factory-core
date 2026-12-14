import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";
import { whyPrivate } from "../src/record-calls.ts";
import { recorded, replay } from "./replay.ts";

// Doodle's calls as an agent really made them, replayed through the real
// routes in the environment: the tool, the server's checks, the board file.

test("a recorded Doodle turn draws on X-3's board in the Shop's look", async () => {
  const pretend = replay("doodle-draws-the-basket");
  const env = await inEnvironment(pretend.claude);
  try {
    assert.equal(
      (await env.press("/api/kobble/explorations/start", { id: "X-3" })).status,
      200,
    );
    type Page = {
      talk: { writing: unknown };
      board: {
        things: {
          kind: string;
          title?: string;
          drawing?: { tokens?: Record<string, string> };
        }[];
      };
    };
    let page = await env.read<Page>("/api/kobble/exploration?id=X-3");
    while (page.talk.writing !== null) {
      await new Promise((done) => setTimeout(done, 10));
      page = await env.read<Page>("/api/kobble/exploration?id=X-3");
    }
    assert.deepEqual(
      pretend.answers[0]?.filter((said) => /does not fit|refused/i.test(said)),
      [],
    );
    const drawing = page.board.things.find((one) => one.kind === "drawing");
    assert.ok(drawing);
    assert.equal(drawing.title, "The basket with the delivery day");
    // In the Shop's own look, its quoted fonts without their quote marks.
    assert.equal(
      drawing.drawing?.tokens?.["--font-display"],
      "Fraunces, Georgia, serif",
    );
  } finally {
    await env.close();
  }
});

test("every recording keeps to its shape and holds nothing private", () => {
  const folder = join(import.meta.dirname, "recorded");
  for (const file of readdirSync(folder)) {
    const text = readFileSync(join(folder, file), "utf8");
    assert.equal(whyPrivate(text), null, file);
    const recording = recorded(file.replace(/\.json$/, ""));
    assert.ok(["recorded", "shape"].includes(recording.origin), file);
    assert.ok(recording.turns.length > 0, file);
  }
  assert.equal(whyPrivate("write to anna@example.com"), "an email address");
  assert.equal(
    whyPrivate("see /Users/anna/Documents/x"),
    "a folder in a person's home",
  );
  assert.equal(whyPrivate("an ordinary line"), null);
});

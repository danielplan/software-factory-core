import assert from "node:assert/strict";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";
import { pretendClaude } from "./pretend-claude.ts";

// A sketch from a real theme file to the board (card 514, and what its fix
// left): Doodle draws in the environment's Shop, whose theme writes its fonts
// in quote marks, through the real routes and the real save. Each reader of
// the theme passed its own tests with made-up values; the board refused the
// drawing in the first real product that quoted a font.

test("Doodle's sketch is drawn in the Shop's own look, its quoted fonts included", async () => {
  const pretend = pretendClaude([
    {
      calls: [
        [
          "draw",
          {
            kind: "html",
            title: "The basket",
            html: "<h3>Your basket</h3><p>2 × Oat milk</p>",
            from: "idea",
          },
        ],
      ],
      reply: "I drew the basket.",
    },
  ]);
  const env = await inEnvironment(pretend.claude);
  try {
    const started = await env.press("/api/kobble/explorations/start", {
      id: "X-3",
    });
    assert.equal(started.status, 200);
    type Page = {
      talk: { writing: unknown };
      board: {
        things: {
          kind: string;
          drawing: { tokens: Record<string, string> };
        }[];
      };
    };
    let page = await env.read<Page>("/api/kobble/exploration?id=X-3");
    while (page.talk.writing !== null) {
      await new Promise((done) => setTimeout(done, 10));
      page = await env.read<Page>("/api/kobble/exploration?id=X-3");
    }
    assert.deepEqual(
      pretend.answers[0]?.filter((said) => /does not fit/.test(said)),
      [],
    );
    const drawing = page.board.things.find((thing) => thing.kind === "drawing");
    assert.ok(drawing, "the drawing is on the board");
    assert.equal(
      drawing.drawing.tokens["--font-body"],
      "Inter Variable, Segoe UI, system-ui, sans-serif",
    );
    assert.equal(
      drawing.drawing.tokens["--font-display"],
      "Fraunces, Georgia, serif",
    );
    assert.equal(drawing.drawing.tokens["--primary"], "#2f6b3f");
  } finally {
    await env.close();
  }
});

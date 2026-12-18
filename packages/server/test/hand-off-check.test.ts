import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExplorationPage } from "../src/extensions/explorations/views.ts";
import { worldFactory } from "./world-factory.ts";

// Hand off, pressed anywhere (the top bar, the wrap-up, Sprocket's window),
// is a turn for Doodle: it checks the plan and asks what is missing; the
// exploration is handed off only on the team's yes to what they'll get.

async function pageOf(base: string): Promise<ExplorationPage> {
  return (await (
    await fetch(`${base}/api/kobble/exploration?id=X-1`)
  ).json()) as ExplorationPage;
}

test("pressing Hand off sends Doodle a turn to check the plan, and hands nothing off by itself", async () => {
  const factory = await worldFactory([
    { calls: [], reply: "One thing is open: which tool reads the speech?" },
  ]);
  try {
    const pressed = await factory.post(
      "/api/kobble/explorations/hand-off-check",
      { id: "X-1", text: "Hand it off." },
    );
    assert.equal(pressed.status, 200);
    while (
      factory.seen.length < 1 ||
      (await pageOf(factory.base)).talk.messages.at(-1)?.text !==
        "One thing is open: which tool reads the speech?"
    )
      await new Promise((resolve) => setTimeout(resolve, 20));

    const prompt = factory.seen[0]?.prompt ?? "";
    assert.match(prompt, /Hand it off\./);
    assert.match(prompt, /pressed Hand off/);
    assert.match(prompt, /readiness check/i);

    const page = await pageOf(factory.base);
    assert.equal(page.exploration.status, "exploring");
    assert.ok(!factory.store.get("explorations", "X-1")?.work);
    assert.equal(
      page.talk.messages.at(-1)?.text,
      "One thing is open: which tool reads the speech?",
    );
  } finally {
    factory.close();
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { explorationsFactory } from "./explorations-factory.ts";

// What Doodle thought of itself (a plan line the team neither agreed nor
// handed over with "you decide") holds back the summary and the hand-off
// (card #629).

test("what Doodle thought of itself holds back the summary and the hand-off until the team answers each line", async () => {
  const lines = ["Guests see a page after paying", "A text goes out too"];
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "plan",
          {
            area: "tech",
            lines: [
              { text: "Texts go through a text service", why: "my idea" },
              { text: "The key stays on the server", youDecide: true },
            ],
          },
        ],
        ["hand_off", {}],
        ["ask", { kind: "ready", lines }],
        ["plan", { area: "tech", lines: [{ id: "l-1", decided: true }] }],
        ["ask", { kind: "ready", lines }],
      ],
      reply: "One more thing.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    const [planned, handed, early, agreed, ready] = factory.answers[0] ?? [];
    assert.match(planned ?? "", /l-1 \(DOODLE'S IDEA, not confirmed/);
    assert.match(planned ?? "", /l-2 \(left to you by the team/);
    assert.match(handed ?? "", /I assumed 1 thing; let's go through it/);
    assert.match(early ?? "", /I assumed 1 thing; let's go through it/);
    assert.doesNotMatch(agreed ?? "", /not confirmed/);
    assert.doesNotMatch(ready ?? "", /I assumed/);
    assert.equal(factory.store.get("explorations", "X-3")?.status, "exploring");
  } finally {
    await factory.close();
  }
});

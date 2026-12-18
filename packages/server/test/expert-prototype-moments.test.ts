import assert from "node:assert/strict";
import { test } from "node:test";

import { experts, said, type Factory, until } from "./expert-helpers.ts";
import { explorationsFactory } from "./explorations-factory.ts";

const POINT = [
  "I opened the pictures.",
  "",
  "```json",
  JSON.stringify(
    {
      point: {
        area: "screens",
        what: "Free and full slots differ only by colour.",
        todo: "Write full on the full ones.",
        change: "I'd write Full on the full slots.",
        why: "About one in twelve men cannot tell red from green (WCAG 1.4.1).",
        steps: [
          "Tom opens the week view.",
          "Monday has free and full slots side by side.",
          "Only their colour differs, red or green.",
        ],
        rule: "WCAG 1.4.1",
        on: "prototype-a",
        source: "WCAG 1.4.1 Use of colour",
      },
    },
    null,
    2,
  ),
  "```",
].join("\n");

const changeTurn = (bigger: boolean) => ({
  calls: [
    [
      "prototype",
      { action: "start", prototype: "A", change: "Slots as a week", bigger },
    ] as [string, Record<string, unknown>],
  ],
  reply: "Made the week view.",
});

const builtDone = async (factory: Factory) => {
  await factory.settled("X-1");
  await until(
    async () => (await factory.page("X-1")).runs.some((run) => run.making),
    (making) => !making,
  );
};

test("a bigger change is a moment: the Expert posts one point, the rest folded, and Doodle takes no turn for it", async () => {
  const factory = await explorationsFactory(
    [
      changeTurn(true),
      { calls: [], reply: POINT },
      { calls: [], reply: "Plan card updated." },
      { calls: [], reply: "Good point." },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Show a week" });
    const messages = await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    const [point] = experts(messages);
    assert.equal(point?.text, "Free and full slots differ only by colour.");
    assert.equal(point.point?.area, "screens");
    assert.equal(point.point.todo, "Write full on the full ones.");
    assert.equal(point.point.prototype, "A");
    assert.equal(point.point.on, "prototype-a");
    assert.equal(point.point.state, "open");
    assert.equal(point.point.change, "I'd write Full on the full slots.");
    // Its own conversation, read-only, with its guide and the moment.
    const look = factory.seen[1];
    assert.equal(look?.readOnly, true);
    assert.ok(look.deny?.includes("Bash(git push:*)"));
    assert.match(look.instructions ?? "", /# The Expert/);
    assert.match(look.prompt, /changed prototype A with a new screen/);
    assert.match(look.prompt, /proto\/X-1-a/);
    // The plan card is updated after the prototype; Doodle does not answer
    // the Expert point itself.
    await until(
      async () => factory.seen.length,
      (length) => length >= 3,
    );
    assert.match(factory.seen[2]?.prompt ?? "", /Bring the plan card/);
    assert.equal(messages.at(-1)?.from, "expert");
    assert.equal((await factory.page("X-1")).expert.thinking, false);
    // Doodle hears of it with the team's next words, and teaches with a
    // concept card when the point needs it.
    await factory.press("/say", { id: "X-1", text: "Hm" });
    await until(
      () => said(factory),
      (now) => now.at(-1)?.from === "kobold",
    );
    assert.match(
      factory.seen[3]?.prompt ?? "",
      /the Expert posted in the chat \(screens\): Free and full .*; it would change: I'd write Full on the full slots\..*Do it, Leave it or Why\?.*explain that idea in a drawing/,
    );
    // Kept in conversation.md with its point.
    assert.equal(
      experts(factory.store.conversation("X-1").messages)[0]?.point?.area,
      "screens",
    );
  } finally {
    await factory.close();
  }
});

test("a small fix does not wake the Expert; the plan card is still updated", async () => {
  const factory = await explorationsFactory(
    [changeTurn(false), { calls: [], reply: "Plan card updated." }],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Make it green" });
    await builtDone(factory);
    const page = await factory.settled("X-1");
    assert.deepEqual(experts(page.talk.messages), []);
    assert.equal(page.talk.messages.at(-1)?.from, "kobold");
    assert.match(page.talk.messages.at(-1)?.text ?? "", /Made/);
    await new Promise((resolve) => setTimeout(resolve, 100));
    assert.equal(factory.seen.length, 2);
    assert.match(factory.seen[1]?.prompt ?? "", /Bring the plan card/);
  } finally {
    await factory.close();
  }
});

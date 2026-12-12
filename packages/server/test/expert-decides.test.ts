import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import {
  decisionsOf,
  houseRulesOf,
} from "../src/extensions/explorations/expert-files.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// What the team does with the Expert's points in the chat: Do it has the
// Expert make the change (a change to a prototype goes to Tinker, and
// Doodle hears of it), Why? answers in the chat, Leave it may become a
// house rule; a point with no change is a remark with no Do it.

const lookAt = (point: object, said = "") =>
  `${said}\n\n\`\`\`json\n${JSON.stringify({ point })}\n\`\`\``;

const POINT = lookAt(
  {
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
  "I opened the pictures.",
);

const ANSWER = lookAt({
  area: "screens",
  what: "In the sun the grey full slots almost disappear.",
  todo: "A darker grey, or the word in bold.",
  why: "Outdoor light washes out low contrast; WCAG asks 3:1.",
  steps: [
    "Tom checks the week outside.",
    "The full slots are light grey and fade in the sun.",
  ],
  rule: "WCAG 1.4.11",
});

type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

async function until<T>(read: () => Promise<T>, done: (value: T) => boolean) {
  for (let tries = 0; tries < 500; tries++) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("It never got there.");
}

const said = async (factory: Factory) =>
  (await factory.settled("X-1")).talk.messages;
const experts = (messages: Said[]) =>
  messages.filter((one) => one.from === "expert");

test("Do it has the Expert ask Tinker for the change; Why? answers as a reply; Leave it with why proposes a house rule the team confirms", async () => {
  const factory = await explorationsFactory(
    [
      { calls: [], reply: POINT },
      { calls: [], reply: ANSWER },
      {
        calls: [
          ["change_prototype", { change: "Write Full on the full slots." }],
        ],
        reply: "Asked Tinker.",
      },
      { calls: [], reply: "Wrote full on the full slots." },
      { calls: [], reply: "Anything else?" },
      {
        calls: [],
        reply:
          '```json\n{"proposals": [{"by": "screens", "text": "Shown in shops, in daylight", "from": ["D-2"]}]}\n```',
      },
    ],
    undefined,
    true,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "@Expert colours ok?" });
    await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    await factory.press("/say", { id: "X-1", text: "@Expert and outside?" });
    const both = experts(
      await until(
        () => said(factory),
        (now) => experts(now).length === 2,
      ),
    );
    const first = both[0]?.point?.id ?? "";
    const second = both[1]?.point?.id ?? "";
    // Why?: the Expert's reasons, as a reply quoting the point.
    await factory.press("/expert/why", { id: "X-1", point: first });
    const why = experts(await said(factory)).at(-1);
    assert.equal(why?.reply?.point, first);
    assert.equal(why.reply.quote, "Free and full slots differ only by colour.");
    assert.match(why.text, /WCAG 1\.4\.1/);
    // A remark has no Do it.
    const remark = await factory.press("/expert/do", {
      id: "X-1",
      point: second,
    });
    assert.equal(remark.status, 409);
    assert.match(String(remark.body.error), /remark/);
    // Do it: the Expert's turn asks Tinker, whose job message appears with
    // what to do; the point is done once Tinker is.
    await factory.press("/expert/do", { id: "X-1", point: first });
    const done = await until(
      () => said(factory),
      (now) =>
        experts(now).find((one) => one.point?.id === first)?.point?.state ===
        "done",
    );
    const job = done.find((one) => one.from === "tinker");
    assert.equal(job?.job?.act, "change");
    assert.equal(job.job.prototype, "A");
    assert.match(
      factory.seen[3]?.prompt ?? "",
      /Write Full on the full slots\. \(The Expert's point: Free and full/,
    );
    // Decided once only.
    assert.equal(
      (await factory.press("/expert/do", { id: "X-1", point: first })).status,
      409,
    );
    // Leave it, with why: logged, and a house rule proposed from it.
    await factory.press("/expert/keep", {
      id: "X-1",
      point: second,
      reason: "Our customers pick up inside the shop",
    });
    const rules = await until(
      async () => houseRulesOf(factory.store).rules,
      (now) => now.length === 1,
    );
    assert.deepEqual(
      decisionsOf(factory.store).decisions.map((one) => [
        one.point,
        one.by,
        one.act,
      ]),
      [
        [first, "screens", "do"],
        [second, "screens", "kept"],
      ],
    );
    assert.equal(rules[0]?.state, "proposed");
    await factory.press("/house-rule", { rule: "H-1", act: "confirm" });
    assert.equal(houseRulesOf(factory.store).rules[0]?.state, "confirmed");
    // Doodle took one turn for all of it, the follow-up once Tinker was
    // done, and heard what the Expert changed so it does not redo it.
    assert.equal(factory.seen.length, 6);
    assert.match(factory.seen[4]?.prompt ?? "", /Tinker is done/);
    assert.match(
      factory.seen[4]?.prompt ?? "",
      /the team pressed Do it on the Expert's point "Free and full slots differ only by colour\."[^\n]*asked Tinker to change prototype/,
    );
    const later = (await said(factory)).slice(
      (await said(factory)).findIndex((one) => one.from === "tinker"),
    );
    assert.deepEqual(
      later.filter((one) => one.from === "kobold").map((one) => one.text),
      ["Anything else?"],
    );
  } finally {
    await factory.close();
  }
});

import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { Review, Round } from "@software-factory/core";

import { explorationsFactory } from "./explorations-factory.ts";

// Look at everything: the UI, product and tech experts look at the whole
// board at once, each in a conversation of its own, and the team gets one
// short list of at most three points; and the switch that lets them speak
// up on their own, or only when asked.

const note = (what: string, source = "plan") =>
  `{"on": null, "where": "The plan", "what": "${what}", "suggestion": "Decide it now.", "why": "Later it costs more.", "source_kind": "${source}", "source": "the plan card"}`;
const answer = (...notes: string[]) =>
  `\`\`\`json\n{"question_back": null, "said": "Looked.", "notes": [${notes.join(",")}]}\n\`\`\``;

const PRODUCT = answer(
  note("Two prices for the same refill clash."),
  note("Nobody said who pays a cancelled refill."),
);
// Asks back, but on the panel it must judge: no question, no notes.
const UI = `\`\`\`json\n{"question_back": "In the shop or at home?", "notes": []}\n\`\`\``;
const TECH = answer(
  note("The price is kept in two places.", "code"),
  note("The codes are kept readable in the database.", "code"),
);
// The short list: the clash first, with the tech note that says the same.
const PICK = `\`\`\`json\n{"points": [{"note": "R-1#1", "also": ["R-3#1"]}, {"note": "R-3#2", "also": []}], "said": "Settle the price first."}\n\`\`\``;

type Page = {
  reviews: (Review & { doing: string | null })[];
  rounds: Round[];
  speakUp: boolean;
};

async function until(
  read: () => Promise<Page>,
  done: (page: Page) => boolean,
): Promise<Page> {
  for (let tries = 0; tries < 300; tries++) {
    const page = await read();
    if (done(page)) return page;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("It never got there.");
}

const pageOf =
  (factory: Awaited<ReturnType<typeof explorationsFactory>>) => async () =>
    (await factory.page("X-1")) as unknown as Page;

test("Look at everything: the three experts look on their own, and the team gets one short list", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: PRODUCT },
    { calls: [], reply: UI },
    { calls: [], reply: TECH },
    { calls: [], reply: PICK },
  ]);
  try {
    const pressed = await factory.press("/review/panel", { id: "X-1" });
    assert.equal(pressed.status, 200);
    const page = await until(
      pageOf(factory),
      (now) => now.rounds[0]?.status === "done",
    );
    const round = page.rounds[0];
    assert.ok(round);
    assert.deepEqual(round.reviews, ["R-1", "R-2", "R-3"]);
    assert.deepEqual(
      page.reviews.map((one) => [one.by, one.round, one.status, one.called]),
      [
        ["product", "P-1", "done", "team"],
        ["ui", "P-1", "done", "team"],
        ["tech", "P-1", "done", "team"],
      ],
    );
    // On the panel no expert asks back.
    assert.equal(page.reviews[1]?.question, null);
    assert.deepEqual(round.points, [
      { review: "R-1", n: 1, also: [{ review: "R-3", n: 1 }] },
      { review: "R-3", n: 2, also: [] },
    ]);
    assert.equal(round.said, "Settle the price first.");
    // Each expert is told it is one of three, in its own area.
    for (const run of factory.seen.slice(0, 3))
      assert.match(run.prompt, /This is a panel look/);
    const pick = factory.seen[3];
    assert.ok(pick);
    assert.equal(pick.readOnly, true);
    assert.deepEqual(pick.tools, []);
    assert.match(pick.prompt, /R-1#1 \(Product expert\)/);
  } finally {
    factory.close();
  }
});

test("when the short list cannot be read, one note from each expert is taken in turn", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: PRODUCT },
    { calls: [], reply: UI },
    { calls: [], reply: TECH },
    { calls: [], reply: "I could not decide." },
  ]);
  try {
    await factory.press("/review/panel", { id: "X-1" });
    const page = await until(
      pageOf(factory),
      (now) => now.rounds[0]?.status === "done",
    );
    assert.deepEqual(
      page.rounds[0]?.points.map((one) => `${one.review}#${String(one.n)}`),
      ["R-1#1", "R-3#1", "R-1#2"],
    );
  } finally {
    factory.close();
  }
});

test("the panel is refused while an expert still looks", async () => {
  const factory = await explorationsFactory();
  try {
    const looking: Review = {
      id: "R-1",
      by: "product",
      on: null,
      asked: null,
      called: "team",
      status: "looking",
      started: new Date().toISOString(),
      finished: null,
      session: "s-1",
      question: null,
      answer: null,
      said: null,
      notes: [],
      problem: null,
      seen: true,
      saw: [],
    };
    writeFileSync(
      join(factory.root, "kobble", "explorations", "X-1", "reviews.json"),
      JSON.stringify({ reviews: [looking] }),
    );
    const again = await factory.press("/review/panel", { id: "X-1" });
    assert.equal(again.status, 409);
    assert.match(String(again.body.error), /still looking/);
  } finally {
    factory.close();
  }
});

test("Doodle asks the three to look at everything on the team's word", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["call_reviewer", { by: "all" }]],
      reply: "The experts are looking.",
    },
    { calls: [], reply: PRODUCT },
    { calls: [], reply: UI },
    { calls: [], reply: TECH },
    { calls: [], reply: PICK },
  ]);
  try {
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "What do the experts say about all of it?",
    });
    const page = await until(
      pageOf(factory),
      (now) => now.rounds[0]?.status === "done",
    );
    assert.equal(page.rounds[0]?.called, "doodle");
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /looking at everything \(P-1\)/,
    );
  } finally {
    factory.close();
  }
});

test("switched off, the reviewers no longer speak up on their own; asked, they still look", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "write_card",
          {
            area: "product",
            lines: [{ text: "Cancelling is free until 24 hours before." }],
          },
        ],
      ],
      reply: "Written on the card.",
    },
  ]);
  process.env.KOBBLE_HAND_DELAY_MS = "20";
  try {
    assert.equal((await pageOf(factory)()).speakUp, true);
    await factory.press("/review/speak-up", { on: false });
    assert.equal((await pageOf(factory)()).speakUp, false);
    await factory.post("/api/kobble/explorations/say", {
      id: "X-1",
      text: "Cancelling should be free a day before.",
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.deepEqual((await pageOf(factory)()).reviews, []);
    await factory.press("/review/speak-up", { on: true });
    assert.equal((await pageOf(factory)()).speakUp, true);
  } finally {
    delete process.env.KOBBLE_HAND_DELAY_MS;
    factory.close();
  }
});

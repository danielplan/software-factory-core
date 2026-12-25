import assert from "node:assert/strict";
import { test } from "node:test";

import { conversationEvents } from "../src/kobble/usage-log.ts";
import {
  askGuide,
  questionProblem,
  readQuestion,
} from "../src/extensions/explorations/expert-asks.ts";
import { experts, until } from "./expert-helpers.ts";
import { table } from "./table-call.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The Expert asks the team one question about their own business before
// Doodle draws anything (and once more before hand-off, when something
// important is still assumed): a step of its own, shown as a question, not
// as a point. Doodle's drawing waits for the team's words.

const ASKS = `Nobody said where the guest is.

\`\`\`json
{"question": {"ask": "Who changes the pick-up time, and where are they standing when they do?", "takes_for_granted": "the guest changes it sitting at home.", "would_change": "Someone in a queue needs it on a phone, in one tap."}, "also": ["how often the time changes twice"]}
\`\`\``;

const NOTHING = `\`\`\`json
{"question": null}
\`\`\``;

const chat = async (factory: Awaited<ReturnType<typeof explorationsFactory>>) =>
  (await factory.settled("X-3")).talk.messages;
const drewAChoice = (board: { things: { kind: string }[] }) =>
  board.things.some((one) => one.kind === "choice");

const ways = [
  { name: "On the home screen", means: "Seen at once" },
  { name: "In the order list", means: "Seen when looking" },
];
const choice = { title: "Where does it show?", ways };
const draws = { calls: [table(choice)] as [string, typeof choice][] };

test("the question is read, and said wrong when it is too long or names a letter", () => {
  assert.equal(
    readQuestion(ASKS)?.question?.ask,
    "Who changes the pick-up time, and where are they standing when they do?",
  );
  assert.equal(readQuestion(NOTHING)?.question, null);
  assert.equal(readQuestion("no block at all"), null);
  assert.equal(questionProblem(ASKS), null);
  assert.match(
    questionProblem(
      `\`\`\`json\n{"question": {"ask": "${"x".repeat(141)}", "takes_for_granted": "a"}}\n\`\`\``,
    ) ?? "",
    /`ask` at most 140 letters/,
  );
  assert.match(
    questionProblem(
      '```json\n{"question": {"ask": "Does prototype B show it?", "takes_for_granted": "a"}}\n```',
    ) ?? "",
    /letter/,
  );
});

test("its guide asks, and carries the wording rules of saying a point", () => {
  const guide = askGuide();
  assert.match(guide, /one question about\s+their real situation/);
  assert.match(guide, /## How you say it/);
  assert.doesNotMatch(guide, /## Your answer/);
});

test(
  "before the first drawing it asks one question; Doodle waits, and draws with the answer",
  {
    skip: "the Expert does not ask about the business (ASKS_ABOUT_BUSINESS is off)",
  },
  async () => {
    const factory = await explorationsFactory(
      [
        { ...draws, reply: "I wait for their answer." },
        { calls: [], reply: ASKS },
        { ...draws, reply: "Drew two ways." },
      ],
      undefined,
      true,
    );
    try {
      await factory.press("/start", { id: "X-3" });
      const messages = await until(
        () => factory.settled("X-3").then((page) => page.talk.messages),
        (now) => experts(now).length === 1,
      );
      const [question] = experts(messages);
      assert.equal(
        question?.text,
        "Who changes the pick-up time, and where are they standing when they do?",
      );
      // A question, not a point: no buttons, and what it rests on.
      assert.equal(question.point, undefined);
      assert.deepEqual(question.question, {
        when: "drawing",
        takes: "the guest changes it sitting at home",
      });
      // Nothing was drawn: Doodle was told to wait for the answer.
      const page = await factory.settled("X-3");
      assert.equal(drewAChoice(page.board), false);
      assert.match(factory.answers[0]?.[0] ?? "", /has just asked the team/);
      // Its own turn: read-only, only to read pages, with the asking guide.
      const look = factory.seen[1];
      assert.equal(look?.readOnly, true);
      assert.deepEqual(look.tools, ["Read", "Grep", "Glob"]);
      assert.match(look.instructions ?? "", /asking before the drawing/);
      assert.match(look.prompt, /about to draw the first thing/);
      assert.match(look.prompt, /Guests see at once/);
      assert.equal(factory.seen.length, 2);
      // The team answers in the chat: Doodle hears the question with it, and
      // draws with it.
      await factory.press("/say", {
        id: "X-3",
        text: "The guest does, usually from the queue outside.",
      });
      const done = await factory.settled("X-3");
      assert.match(
        factory.seen[2]?.prompt ?? "",
        /the Expert asked the team before the drawing: "Who changes the pick-up time.*" \(the plan assumes the guest changes it sitting at home\)/,
      );
      assert.equal(
        done.board.things.some((one) => one.kind === "choice"),
        true,
      );
      assert.equal(factory.seen.length, 3);
      // Kept in the conversation with its answer, and read back.
      const kept = factory.store
        .conversation("X-3")
        .messages.find((one) => one.question);
      assert.equal(kept?.question?.answered, true);
    } finally {
      await factory.close();
    }
  },
);

test(
  "with nothing to ask it says nothing, and Doodle draws at once, once asked",
  {
    skip: "the Expert does not ask about the business (ASKS_ABOUT_BUSINESS is off)",
  },
  async () => {
    const factory = await explorationsFactory(
      [
        {
          calls: [
            table(choice),
            table({ id: "choice-1", title: "Where does it show now?" }),
          ],
          reply: "Two ways.",
        },
        { calls: [], reply: NOTHING },
      ],
      undefined,
      true,
    );
    try {
      await factory.press("/start", { id: "X-3" });
      const page = await factory.settled("X-3");
      assert.match(factory.answers[0]?.[0] ?? "", /Added choice-1/);
      assert.equal(experts(page.talk.messages).length, 0);
      assert.equal(
        page.board.things.some((one) => one.kind === "choice"),
        true,
      );
      // It asked once; the second call did not ask again.
      assert.equal(factory.seen.length, 2);
    } finally {
      await factory.close();
    }
  },
);

test(
  "while the question is open, a second try to draw in the turn is refused, and the team's words answer it",
  {
    skip: "the Expert does not ask about the business (ASKS_ABOUT_BUSINESS is off)",
  },
  async () => {
    const factory = await explorationsFactory(
      [
        {
          calls: [table(choice), table(choice)],
          reply: "Waiting.",
        },
        { calls: [], reply: ASKS },
        { ...draws, reply: "Drew it." },
      ],
      undefined,
      true,
    );
    try {
      await factory.press("/start", { id: "X-3" });
      await until(
        () => chat(factory),
        (now) => experts(now).length === 1,
      );
      const [, again] = factory.answers[0] ?? [];
      assert.match(again ?? "", /still open in the chat/);
      assert.equal(drewAChoice((await factory.settled("X-3")).board), false);
      await factory.press("/say", { id: "X-3", text: "skip" });
      const page = await factory.settled("X-3");
      assert.equal(
        page.board.things.some((one) => one.kind === "choice"),
        true,
      );
    } finally {
      await factory.close();
    }
  },
);

test("with the Expert not speaking up by itself it asks nothing", async () => {
  const factory = await explorationsFactory([
    {
      calls: [["card", { title: "A way", content: "<b>One</b>" }]],
      reply: "A way.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    const page = await factory.settled("X-3");
    assert.equal(
      page.board.things.some((one) => one.kind === "card"),
      true,
    );
    assert.equal(factory.seen.length, 1);
  } finally {
    await factory.close();
  }
});

test("a drawing already on the board is past the first drawing: nothing is asked", async () => {
  const factory = await explorationsFactory(
    [{ ...draws, reply: "Two ways." }],
    undefined,
    true,
  );
  try {
    // X-1 has things on its board already.
    await factory.press("/say", { id: "X-1", text: "Add a way" });
    await factory.settled("X-1");
    assert.equal(factory.seen.length, 1);
  } finally {
    await factory.close();
  }
});

test(
  "a first prototype waits for the question too, and hand-off is asked about once more",
  {
    skip: "the Expert does not ask about the business (ASKS_ABOUT_BUSINESS is off)",
  },
  async () => {
    const factory = await explorationsFactory(
      [
        {
          calls: [
            [
              "prototype",
              {
                action: "start",
                way: { name: "One page", difference: "All on the home screen" },
              },
            ],
          ],
          reply: "Waiting.",
        },
        { calls: [], reply: ASKS },
        { calls: [["hand_off", {}]], reply: "Handing off." },
        { calls: [], reply: ASKS },
        { calls: [["hand_off", {}]], reply: "Handing off now." },
      ],
      undefined,
      true,
    );
    try {
      await factory.press("/start", { id: "X-3" });
      await until(
        () => chat(factory),
        (now) => experts(now).length === 1,
      );
      assert.match(factory.answers[0]?.[0] ?? "", /has just asked the team/);
      assert.equal(
        (await factory.settled("X-3")).board.things.some(
          (one) => one.kind === "prototype",
        ),
        false,
      );
      // Before hand-off it asks again, once.
      await factory.press("/say", { id: "X-3", text: "The guest does." });
      const messages = await until(
        () => chat(factory),
        (now) => experts(now).length === 2,
      );
      assert.equal(experts(messages)[1]?.question?.when, "hand-off");
      assert.match(factory.answers[1]?.[0] ?? "", /has just asked the team/);
      assert.match(
        factory.seen[3]?.prompt ?? "",
        /about to hand the exploration off/,
      );
      // Answered, the hand-off is not asked about again.
      await factory.press("/say", {
        id: "X-3",
        text: "From the phone, one tap.",
      });
      await factory.settled("X-3");
      assert.doesNotMatch(factory.answers[2]?.[0] ?? "", /has just asked/);
      assert.equal(experts(await chat(factory)).length, 2);
    } finally {
      await factory.close();
    }
  },
);

test("the usage log keeps the question the Expert asked, for a study", () => {
  const question = { when: "drawing" as const, takes: "where the guest is" };
  const [event] = conversationEvents(
    { session: null, messages: [] },
    { session: null, messages: [{ from: "expert", text: "Who?", question }] },
  );
  assert.deepEqual(event, { event: "expert-said", text: "Who?", question });
});

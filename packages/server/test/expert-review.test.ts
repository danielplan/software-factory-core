// The Expert: what it finds is asked by Doodle in its name, one question at
// a time, and only the read before what they'll get ever holds anything up.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import {
  ExpertInChat,
  type ExpertOn,
} from "../src/extensions/explorations/expert.ts";
import { readReview } from "../src/extensions/explorations/expert-review.ts";
import {
  expertStateOf,
  keepFindings,
} from "../src/extensions/explorations/expert-state.ts";
import {
  type Factory,
  GAP,
  answersAsk,
  found,
  lastAsk,
  readyCall,
  until,
} from "./expert-helpers.ts";
import { inEnvironment } from "./environment.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { pretendClaude } from "./pretend-claude.ts";

const said = async (factory: Factory) =>
  (await factory.settled("X-1")).talk.messages;
const experts = (messages: Said[]) =>
  messages.filter((one) => one.from === "expert");
const reads = (factory: Factory) =>
  factory.looks.filter((look) =>
    /about to be shown to the team/.test(look.prompt),
  );

test("the first ready is read: the finding comes as one question of the Expert's, then what they'll get", async () => {
  const factory = await explorationsFactory(
    [
      { calls: [readyCall()], reply: "Here." },
      { calls: [answersAsk("F-1")], reply: "" },
      {
        calls: [readyCall([{ finding: "F-1", how: "the old one" }])],
        reply: "Here.",
      },
    ],
    undefined,
    (prompt) => (/about to be shown/.test(prompt) ? found(GAP) : found()),
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Done?" });
    await until(
      () => said(factory),
      (now) => factory.answers.length === 1 && now.length > 0,
    );
    // Not shown yet: the finding went back to Doodle.
    assert.match(factory.answers[0]?.[0] ?? "", /not shown yet[\s\S]*F-1/);
    assert.equal(lastAsk(await said(factory)), undefined);
    await factory.press("/say", { id: "X-1", text: "Ask it" });
    const asked = await until(
      () => said(factory),
      (now) => lastAsk(now)?.kind === "answers",
    );
    const ask = lastAsk(asked);
    assert.equal(ask?.kind === "answers" && ask.expert?.finding, "F-1");
    assert.equal(experts(asked).length, 0);
    await factory.press("/answer", {
      id: "X-1",
      ask: ask?.id,
      picked: ["No new picture"],
      text: "No new picture",
    });
    const ready = await until(
      () => said(factory),
      (now) => lastAsk(now)?.kind === "ready",
    );
    const shown = lastAsk(ready);
    assert.deepEqual(shown?.kind === "ready" && shown.read, { left: 0 });
    assert.equal(reads(factory).length, 1);
  } finally {
    await factory.close();
  }
});

test("Let Bolt decide leaves it to Bolt", async () => {
  const factory = await explorationsFactory(
    [{ calls: [answersAsk("F-1")], reply: "" }],
    undefined,
    () => found(GAP),
  );
  try {
    await factory.press("/expert/ask", { id: "X-1", words: "The plan" });
    const messages = await until(
      () => said(factory),
      (now) => lastAsk(now)?.kind === "answers",
    );
    // A press adds no message in their name.
    assert.deepEqual(
      messages.filter((one) => one.from === "you" && /plan/i.test(one.text)),
      [],
    );
    const ask = lastAsk(messages);
    await factory.press("/answer", {
      id: "X-1",
      ask: ask?.id,
      picked: [],
      bolt: true,
      text: "Let Bolt decide",
    });
    assert.equal(
      expertStateOf(factory.store, "X-1").findings[0]?.state,
      "left",
    );
    // Doodle cannot call it settled afterwards.
    const expert = new ExpertInChat({ store: () => factory.store } as ExpertOn);
    expert.ready("X-1", [{ finding: "F-1", how: "Bolt decides." }]);
    assert.equal(
      expertStateOf(factory.store, "X-1").findings[0]?.state,
      "left",
    );
  } finally {
    await factory.close();
  }
});

test("a send only sends: nothing is read, and what nobody settled goes to Bolt", async () => {
  const pretend = pretendClaude([]);
  const env = await inEnvironment(pretend.claude);
  try {
    keepFindings(env.store, "X-1", [{ ...GAP, state: "found" }]);
    const sent = await env.press("/api/kobble/explorations/hand-off", {
      id: "X-1",
    });
    assert.equal(sent.status, 200, JSON.stringify(sent.body));
    assert.deepEqual(sent.body["leftToBolt"], [GAP.bolt]);
    assert.equal(pretend.looks.length, 0);
    assert.match(
      env.store.plan("X-1") ?? "",
      /Left to Bolt to decide:\*\*\n\n- What the agent gets/,
    );
  } finally {
    await env.close();
  }
});

test("asked under Not sure?, it only says what it thinks, with the question", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [
          [
            "ask",
            {
              kind: "answers",
              question: "Where should it wait?",
              chips: [{ label: "Here" }, { label: "There" }],
            },
          ],
        ],
        reply: "",
      },
    ],
    undefined,
    () =>
      found(undefined, {
        title: "Here",
        what: "I would keep it on the phone.",
      }),
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Go" });
    const ask = lastAsk(
      await until(
        () => said(factory),
        (now) => lastAsk(now) !== undefined,
      ),
    );
    await factory.press("/expert/ask", {
      id: "X-1",
      words: "Where should it wait?",
      ask: ask?.id,
    });
    const noted = await until(
      () => said(factory),
      (now) => {
        const last = lastAsk(now);
        return last?.kind === "answers" && last.note !== undefined;
      },
    );
    const last = lastAsk(noted);
    assert.equal(last?.kind === "answers" && last.answered, undefined);
    assert.equal(experts(noted).length, 0);
  } finally {
    await factory.close();
  }
});

test("asked again while it looks, it looks once", async () => {
  let finish = () => {};
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const factory = await explorationsFactory([], undefined, async () => {
    await held;
    return found(undefined, { title: "Fine", what: "That works." });
  });
  try {
    const press = { id: "X-1", words: "Does it work?", title: "The plan" };
    await factory.press("/expert/ask", press);
    await factory.press("/expert/ask", press);
    finish();
    await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    assert.equal(factory.looks.length, 1);
  } finally {
    await factory.close();
  }
});

test("@Expert with nothing to decide: its box, no buttons, Doodle takes no turn", async () => {
  const factory = await explorationsFactory([], undefined, () =>
    found(undefined, { title: "Fine", what: "That works outside too." }),
  );
  try {
    await factory.press("/say", { id: "X-1", text: "@Expert does it work?" });
    const messages = await until(
      () => said(factory),
      (now) => experts(now).length === 1,
    );
    assert.equal(experts(messages)[0]?.note?.what, "That works outside too.");
    assert.equal(factory.seen.length, 0);
  } finally {
    await factory.close();
  }
});

test("it reads along after an answered question, and Doodle asks what it found", async () => {
  const factory = await explorationsFactory(
    [
      {
        calls: [
          [
            "ask",
            {
              kind: "answers",
              question: "Where?",
              chips: [{ label: "Here" }, { label: "There" }],
            },
          ],
        ],
        reply: "",
      },
      { calls: [], reply: "Good." },
      { calls: [answersAsk("F-1")], reply: "" },
    ],
    undefined,
    (prompt) => (/they answered/.test(prompt) ? found(GAP) : found()),
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Go" });
    const first = lastAsk(
      await until(
        () => said(factory),
        (now) => lastAsk(now) !== undefined,
      ),
    );
    await factory.press("/answer", {
      id: "X-1",
      ask: first?.id,
      picked: ["Here"],
      text: "Here",
    });
    const asked = await until(
      () => said(factory),
      (now) => {
        const last = lastAsk(now);
        return last?.kind === "answers" && last.expert !== undefined;
      },
    );
    assert.equal(experts(asked).length, 0);
  } finally {
    await factory.close();
  }
});

test("the person writes while it looks: Doodle answers first, the finding still comes", async () => {
  let finish = () => {};
  const held = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const factory = await explorationsFactory(
    [
      { calls: [["call_expert", { asked: "Is it fine?" }]], reply: "Yes?" },
      { calls: [], reply: "Sure." },
      { calls: [answersAsk("F-1")], reply: "" },
    ],
    undefined,
    async () => {
      await held;
      return found(GAP);
    },
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Ask the Expert" });
    await until(
      async () => factory.looks.length,
      (length) => length === 1,
    );
    await factory.press("/say", { id: "X-1", text: "And another thing" });
    await until(
      async () => factory.answers.length,
      (length) => length >= 1,
    );
    assert.match(factory.answers[0]?.[0] ?? "", /The team wrote/);
    finish();
    await until(
      () => said(factory),
      (now) => {
        const last = lastAsk(now);
        return last?.kind === "answers" && last.expert !== undefined;
      },
    );
  } finally {
    await factory.close();
  }
});

test("an Expert that cannot run: what they'll get shows, with no line about it", async () => {
  const factory = await explorationsFactory(
    [{ calls: [readyCall()], reply: "Here." }],
    undefined,
    () => null,
  );
  try {
    await factory.press("/say", { id: "X-1", text: "Done?" });
    const ready = lastAsk(
      await until(
        () => said(factory),
        (now) => lastAsk(now)?.kind === "ready",
      ),
    );
    assert.equal(ready?.kind === "ready" && ready.read, undefined);
  } finally {
    await factory.close();
  }
});

test("a finding that says what it would do within what it noticed is not lost", () => {
  const answer = `\`\`\`json
{"findings":[{"kind":"product","title":"Paid orders are given away","what":"A late cancel still arrives. I would stop at 4."}],"say":null}
\`\`\``;
  const [finding] = readReview(answer, { kind: "read" })?.findings ?? [];
  assert.equal(finding?.title, "Paid orders are given away");
  assert.equal(finding.todo, "");
  // The builder still gets the point.
  assert.equal(finding.bolt, finding.what);
});

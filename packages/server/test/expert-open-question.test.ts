// The Expert's question while the person talks on (decisions 1177, 1202).

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Said } from "@software-factory/core";

import type { Talk } from "../src/coach/talk.ts";
import { Asking } from "../src/extensions/explorations/asks.ts";
import { expertStateOf } from "../src/extensions/explorations/expert-state.ts";
import { inTalk } from "../src/extensions/explorations/talk-view.ts";
import {
  type Factory,
  GAP,
  answersAsk,
  found,
  lastAsk,
  until,
} from "./expert-helpers.ts";
import { explorationsFactory } from "./explorations-factory.ts";

const said = async (factory: Factory): Promise<Said[]> =>
  (await factory.settled("X-1")).talk.messages;

test("the Expert's question stays open over a question back; sent with it open, it is left to Bolt", async () => {
  const factory = await explorationsFactory(
    [
      { calls: [answersAsk("F-1")], reply: "" },
      { calls: [], reply: "Because the old one stays." },
    ],
    undefined,
    () => found(GAP),
  );
  try {
    await factory.press("/expert/ask", { id: "X-1", words: "The plan" });
    await until(
      () => said(factory),
      (now) => lastAsk(now)?.kind === "answers",
    );
    await factory.press("/say", { id: "X-1", text: "Why?" });
    const back = await until(
      () => said(factory),
      (now) => now.some((one) => /old one stays/.test(one.text)),
    );
    assert.equal(lastAsk(back)?.answered, undefined);
    // What Doodle's send does before it goes.
    const talk = {
      messages: factory.store.conversation("X-1").messages.map(inTalk),
      after: [],
      rewrite: () => true,
    } as unknown as Talk;
    const asking = new Asking({
      store: () => factory.store,
      talk: () => talk,
      onChange: () => undefined,
      point: () => undefined,
    });
    asking.refuseOpenQuestion("X-1");
    assert.equal(
      expertStateOf(factory.store, "X-1").findings[0]?.state,
      "left",
    );
  } finally {
    await factory.close();
  }
});

// The Expert's read as a plan is sent (card #985): it warns once and never
// holds anything back.

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Claude, KobbleStore, type Said } from "@software-factory/core";

import type { Talk } from "../src/coach/talk.ts";
import { newExploration } from "../src/extensions/explorations/actions.ts";
import { ChatNews } from "../src/extensions/explorations/chat-news.ts";
import {
  beforeSending,
  type SendingOn,
} from "../src/extensions/explorations/last-read.ts";
import { savePlan } from "../src/extensions/explorations/plan-text.ts";

function world(answer: () => string | null) {
  const root = mkdtempSync(join(tmpdir(), "last-read-"));
  const store = new KobbleStore(root);
  newExploration(
    store,
    { title: "Delivery fee", idea: "Show the fee in the basket." },
    null,
  );
  const reads: string[] = [];
  const claude = {
    run: async ({ prompt }: { prompt: string }) => {
      reads.push(prompt);
      const text = answer();
      return text === null ? { ok: false, text: "" } : { ok: true, text };
    },
  } as unknown as Claude;
  const posted: Said[] = [];
  const talk = {
    get messages() {
      return store.conversation("X-1").messages;
    },
    after: [],
    post: (message: Said) => {
      posted.push(message);
      const kept = store.conversation("X-1");
      store.saveConversation("X-1", {
        ...kept,
        messages: [...kept.messages, message],
      });
    },
  } as unknown as Talk;
  const on: SendingOn = {
    claude,
    project: root,
    root,
    store: () => store,
    talk: () => talk,
    news: new ChatNews(),
    thinking: (_id, work) => work(),
  };
  savePlan(store, "X-1", "## What it does\n\nShows the fee.", "kobold");
  return {
    on,
    store,
    reads,
    posted,
    close: () => {
      rmSync(root, { recursive: true, force: true });
    },
  };
}

const found = (words: string | null, left?: string[]) =>
  "```json\n" + JSON.stringify({ found: words, left }) + "\n```";

test("nothing found: it goes", async () => {
  const { on, posted, close } = world(() => found(null));
  try {
    assert.equal(await beforeSending(on, "X-1"), null);
    assert.deepEqual(posted, []);
  } finally {
    close();
  }
});

test("something found: said once, and the next send of the same plan leaves it to Bolt", async () => {
  const { on, store, reads, posted, close } = world(() =>
    found("What does an empty basket show? Say, or let Bolt decide.", [
      "What an empty basket shows is open.",
    ]),
  );
  try {
    assert.deepEqual(await beforeSending(on, "X-1"), {
      found: "What does an empty basket show? Say, or let Bolt decide.",
      failed: false,
    });
    assert.equal(posted[0]?.from, "expert");
    assert.match(reads[0] ?? "", /Shows the fee\./);
    assert.equal(await beforeSending(on, "X-1"), null);
    assert.equal(reads.length, 1);
    // The plan says what is open; what the team was asked stays in the talk.
    assert.match(
      store.plan("X-1") ?? "",
      /Left to Bolt to decide:\*\*\n\n- What an empty basket shows is open\./,
    );
    assert.doesNotMatch(store.plan("X-1") ?? "", /let Bolt decide/);
  } finally {
    close();
  }
});

test("a plan changed after the finding is read again", async () => {
  const { on, store, reads, close } = world(() => found("What when empty?"));
  try {
    await beforeSending(on, "X-1");
    savePlan(store, "X-1", "## What it does\n\nShows nothing.", "kobold");
    assert.ok(await beforeSending(on, "X-1"));
    assert.equal(reads.length, 2);
  } finally {
    close();
  }
});

test("an Expert that cannot run says so, and the next send goes", async () => {
  const { on, store, posted, close } = world(() => null);
  try {
    assert.deepEqual(await beforeSending(on, "X-1"), {
      found: "",
      failed: true,
    });
    assert.equal(posted[0]?.sending?.failed, true);
    assert.equal(await beforeSending(on, "X-1"), null);
    assert.doesNotMatch(store.plan("X-1") ?? "", /Left to Bolt/);
  } finally {
    close();
  }
});

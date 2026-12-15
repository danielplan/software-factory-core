import assert from "node:assert/strict";
import { test } from "node:test";

import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { cardUpdater } from "../src/extensions/explorations/card-update.ts";
import { EMPTY_CARD, writeLines } from "../src/extensions/explorations/card.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { inGit } from "./git-project.ts";
import { standIn } from "./pretend-claude.ts";
import { builds, made, prototypesOf, SERVER } from "./prototype-helpers.ts";

// Doodle writes the card from the whole conversation and the prototype as it
// is now, at every hand-off and in a turn that changed the prototype.

const OLD = writeLines(EMPTY_CARD, "uiux", [
  { text: "Big black buttons on every card", agreed: true },
  { text: "One list of signals", agreed: true },
]);

const REWRITE = JSON.stringify({
  areas: {
    uiux: {
      lines: [
        { id: "l-1", text: "Small buttons, few of them black", agreed: true },
        {
          text: "New signals sit in a stack, with Sieve inside",
          agreed: true,
        },
      ],
      remove: ["l-2"],
    },
  },
});

test("the card is rewritten from the conversation and the prototype as it is now", async () => {
  const factory = await explorationsFactory([], SERVER);
  const { prototypes } = prototypesOf(factory);
  try {
    inGit(factory.project);
    await builds(
      prototypes,
      explorationOf(factory.store, "X-1"),
      { prototype: "A", change: "Say one" },
      { "screen.txt": "one" },
    );
    factory.store.saveCard("X-1", OLD);
    factory.store.saveConversation("X-1", {
      session: null,
      messages: [
        { from: "you", text: "Make the buttons smaller, not so many black." },
        { from: "kobold", text: "Done: smaller buttons." },
        {
          from: "you",
          text: "Hand off 2 sits on the Ready to hand off title.",
        },
      ],
    });
    const claude = standIn([REWRITE]);
    const update = cardUpdater({
      claude: claude.claude,
      project: factory.project,
      store: () => factory.store,
    });
    await update("X-1");
    const card = factory.store.card("X-1");
    assert.deepEqual(
      card?.uiux.map((one) => one.text),
      [
        "Small buttons, few of them black",
        "New signals sit in a stack, with Sieve inside",
      ],
    );
    const prompt = claude.seen[0]?.prompt ?? "";
    // What it reads: the card as it was, with its ids, every word said in
    // the chat, the board, and the prototype's changes.
    assert.match(prompt, /l-1 \(agreed\): Big black buttons on every card/);
    assert.match(prompt, /Hand off 2 sits on the Ready to hand off title/);
    assert.match(prompt, /screen\.txt/);
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a card that cannot be brought up to date says so, and stays as it was", async () => {
  const factory = await explorationsFactory([], null);
  try {
    factory.store.saveCard("X-1", OLD);
    for (const answer of [
      null,
      "I changed it, honestly.",
      '{"areas":{"x":1}}',
    ]) {
      const update = cardUpdater({
        claude: standIn([answer]).claude,
        project: factory.project,
        store: () => factory.store,
      });
      await assert.rejects(
        update("X-1"),
        /Doodle could not bring the card up to date/,
      );
      assert.deepEqual(factory.store.card("X-1"), OLD);
    }
  } finally {
    await factory.close();
  }
});

import assert from "node:assert/strict";
import { test } from "node:test";

import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import { stopWords } from "../src/i18n/server-texts.ts";
import { resources } from "../src/i18n/resources.ts";
import { boardIsEmpty } from "../src/extensions/explorations/board/reading.ts";

// The empty board's one quiet line (no card over the board, no steps: the
// chat shows what Doodle does), and why Doodle stopped, in each language.

const pageWith = (
  things: number,
  status: string,
  talk: { writing: string | null; problem: string | null },
) =>
  ({
    exploration: { status },
    // The problem is always on the board; the explorer draws the rest.
    board: {
      things: [
        { kind: "problem" },
        ...Array.from({ length: things }, () => ({ kind: "note" })),
      ],
    },
    talk,
  }) as never;

test("the quiet line shows on a board with nothing drawn yet, never over things", () => {
  const idle = { writing: null, problem: null };
  assert.equal(boardIsEmpty(pageWith(0, "exploring", idle)), true);
  assert.equal(
    boardIsEmpty(pageWith(0, "exploring", { writing: "", problem: null })),
    true,
  );
  assert.equal(boardIsEmpty(pageWith(1, "exploring", idle)), false);
  assert.equal(boardIsEmpty(pageWith(0, "waiting", idle)), false);
});

test("the reason is in plain words in each language, with the way out apart", () => {
  const server = {
    signedOut:
      "Claude Code is not signed in. Run claude once in a terminal to sign in, then try again.",
    none: "The explorer stopped: no reason given. Try again.",
    some: "The explorer stopped: it ran out of room. Try again.",
  };
  const en = messagesIn("en");
  assert.equal(
    stopWords(server.signedOut, en).reason,
    "Claude Code is not signed in",
  );
  assert.equal(
    stopWords(server.none, en).reason,
    "The explorer stopped: no reason given",
  );
  assert.equal(
    stopWords(server.some, en).reason,
    "The explorer stopped: it ran out of room",
  );
  assert.equal(
    stopWords("Claude Code is not on this computer. Install it.", en).reason,
    "Claude Code is not on this computer",
  );
  assert.equal(stopWords("Something else.", en).reason, "Something else");
  for (const locale of LOCALES.filter((one) => one !== "en")) {
    const said = messagesIn(locale);
    for (const problem of Object.values(server))
      assert.notEqual(
        stopWords(problem, said).reason,
        stopWords(problem, en).reason,
        `${locale}: ${problem}`,
      );
  }
});

test("the old reading card's words are gone; the quiet line names Doodle in every language", () => {
  for (const locale of LOCALES) {
    const explore = resources[locale].translation.explore as Record<
      string,
      unknown
    >;
    assert.equal(explore["reading"], undefined, locale);
    assert.match(
      String((explore["board"] as Record<string, string>)["empty"]),
      /\{\{name\}\}/,
      locale,
    );
  }
});

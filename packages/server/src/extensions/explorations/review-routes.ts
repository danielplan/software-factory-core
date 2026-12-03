// The reviewers' buttons: calling one over to a thing on the board (or
// the whole board), answering the question it asked back, what the team
// does with a note (fix it, keep it, open it again), a raised hand seen,
// sending a persona to try a prototype (the test user, through Testing),
// and the team's house rules: confirming, turning down, changing or
// taking one away.

import {
  type KobbleStore,
  REVIEWERS,
  type Reviewer,
} from "@software-factory/core";

import { field, optionalText, text } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { changeRule, RULE_ACTS } from "./house-rules.ts";
import { saveReviewerSettings } from "./review-files.ts";
import type { ExplorationReviewers } from "./reviewers.ts";
import { prototypeOf } from "./versions.ts";

const NOTE_ACTS = ["fix", "keep", "open"] as const;

export function reviewRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  on: {
    reviewers: ExplorationReviewers;
    // The test user: a persona tries a prototype (Testing's plug).
    test: (body: { id: string; key: string; task: string }) => unknown;
  },
): Record<string, Route> {
  const { reviewers } = on;
  return {
    "POST /api/kobble/explorations/review/call": button((body) => ({
      review: reviewers.call(field(body, "id"), {
        by: reviewerOf(field(body, "by")),
        on: optionalText(body, "on") || null,
        asked: optionalText(body, "asked") ?? null,
        called: "team",
      }),
    })),
    "POST /api/kobble/explorations/review/answer": button((body) => ({
      review: reviewers.answer(
        field(body, "id"),
        field(body, "review"),
        field(body, "text"),
      ),
    })),
    "POST /api/kobble/explorations/review/note": button((body) => {
      const act = field(body, "act");
      if (!NOTE_ACTS.includes(act as (typeof NOTE_ACTS)[number]))
        throw new Refused(`A note is fixed, kept or opened, not “${act}”.`);
      const n = Number((body as { n?: unknown }).n);
      if (!Number.isInteger(n)) throw new Refused("Say which note.");
      return {
        review: reviewers.note(field(body, "id"), field(body, "review"), n, {
          act: act as (typeof NOTE_ACTS)[number],
          ...(optionalText(body, "reason")
            ? { reason: text(body, "reason") }
            : {}),
        }),
      };
    }),
    "POST /api/kobble/explorations/review/panel": button((body) => ({
      round: reviewers.panel(field(body, "id"), "team"),
    })),
    "POST /api/kobble/explorations/review/speak-up": button((body) => ({
      settings: saveReviewerSettings(store(), {
        speakUp: (body as { on?: unknown } | null)?.on === true,
      }),
    })),
    "POST /api/kobble/explorations/review/seen": button((body) => ({
      review: reviewers.seen(field(body, "id"), field(body, "review")),
    })),
    ...moreRoutes(store, button, on.test),
  };
}

// The test user, and the house rules.
function moreRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  test: (body: { id: string; key: string; task: string }) => unknown,
): Record<string, Route> {
  return {
    "POST /api/kobble/explorations/review/test": button((body) => {
      const id = field(body, "id");
      const key = field(body, "key");
      return { test: test({ id, key, task: tryTask(store(), id, key) }) };
    }),
    "POST /api/kobble/explorations/house-rule": button((body) => ({
      rules: changeRule(store(), {
        rule: field(body, "rule"),
        act: ruleActOf(field(body, "act")),
        ...(optionalText(body, "text") ? { text: text(body, "text") } : {}),
      }),
    })),
  };
}

// What the test user is asked to do: use the prototype as on an ordinary
// day, for what it is for.
function tryTask(store: KobbleStore, id: string, key: string): string {
  const made = prototypeOf(store.board(id), key);
  if (!made) return "Use it the way you would on an ordinary day.";
  const what = made.difference.trim();
  const day = `Use “${made.name}” the way you would on an ordinary day`;
  return what ? `${day}: ${what}` : `${day}.`;
}

function ruleActOf(act: string): (typeof RULE_ACTS)[number] {
  const found = RULE_ACTS.find((one) => one === act);
  if (!found)
    throw new Refused(`Do what with the rule? ${RULE_ACTS.join(", ")}.`);
  return found;
}

function reviewerOf(by: string): Reviewer {
  if (!REVIEWERS.includes(by as Reviewer))
    throw new Refused(`There is no reviewer “${by}”: ui, tech or product.`);
  return by as Reviewer;
}

// Send under an interactive sketch (decision 0110): the answer the sketch
// gave, the state it keeps and a picture of it as it was, kept on the drawing;
// the question it answers folds to it, and Doodle hears it as the team's own
// words. What comes from the sketch is only words and a state, checked here
// again; nothing but the team's press sends it.

import {
  HTML_DRAWING_MAX,
  type KobbleStore,
  SENT_STATE_MAX,
  SENT_WORDS_MAX,
  type Thing,
} from "@software-factory/core";
import { z } from "zod";

import { logged } from "../../kobble/logged-store.ts";
import { Refused } from "../../refused.ts";
import { thingOf, withThing } from "./board-things.ts";
import { checkHtml, withoutScripts } from "./drawing-html.ts";
import type { ExplorationTalks } from "./talks.ts";

export const sendActSchema = z.object({
  act: z.literal("send"),
  id: z.string(),
  words: z.string().trim().min(1).max(SENT_WORDS_MAX),
  state: z.string().max(SENT_STATE_MAX),
  picture: z.string().max(HTML_DRAWING_MAX).optional(),
});

// A card stopped by its frame (a script error, or gone silent): Doodle hears
// it once for that version, with the next words, and can repair it.
export const brokeActSchema = z.object({
  act: z.literal("broke"),
  id: z.string(),
});

export function cardBroke(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  card: string,
): void {
  const board = store.board(id);
  const thing = thingOf(board, card);
  if (thing.kind !== "card" || thing.broke === thing.shown) return;
  store.saveBoard(id, withThing(board, { ...thing, broke: thing.shown }));
  talks.personDid(
    id,
    `the card “${thing.title}” (${card}) stopped working, so repair it`,
  );
}

// The picture as it may be kept: no script, nothing from outside; else none.
function kept(picture: string | undefined): string | undefined {
  if (!picture) return undefined;
  try {
    return checkHtml(withoutScripts(picture));
  } catch {
    return undefined;
  }
}

// A tap on a card is said once, as the team's own words: the same answer
// again is not heard twice.
function cardSent(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  card: Extract<Thing, { kind: "card" }>,
  act: z.infer<typeof sendActSchema>,
): void {
  // Every tap is in the log, also the same answer again.
  logged(store, id, () => [tapEvent(card, act)]);
  if (card.sent?.words === act.words && card.sent.state === act.state) return;
  const sent = { words: act.words, state: act.state };
  store.saveBoard(id, withThing(store.board(id), { ...card, sent }));
  talks.asking.personSaid(id);
  void talks.say(id, tappedWords(card, act.words));
}

const tappedWords = (on: { title: string }, words: string) =>
  `On “${on.title}”: ${words}.`;

// A tap, not typed: what was tapped, and the words it says in the chat.
function tapEvent(
  card: Extract<Thing, { kind: "card" }>,
  act: z.infer<typeof sendActSchema>,
) {
  return {
    event: "card-tapped",
    card: card.id,
    title: card.title,
    words: act.words,
    state: act.state,
    said: tappedWords(card, act.words),
    by: "person",
  };
}

export function sketchSent(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  act: z.infer<typeof sendActSchema>,
): void {
  const board = store.board(id);
  const thing = thingOf(board, act.id);
  if (thing.kind === "card") {
    cardSent(store, talks, id, thing, act);
    return;
  }
  if (
    thing.kind !== "drawing" ||
    thing.drawing.form !== "html" ||
    !thing.drawing.interactive
  )
    throw new Refused(`${act.id} is not an interactive sketch.`);
  logged(store, id, () => [
    {
      event: "tapped",
      thing: thing.id,
      title: thing.title,
      words: act.words,
      state: act.state,
      by: "person",
    },
  ]);
  // The same answer twice (two quick presses) is heard once.
  const same =
    thing.sent?.words === act.words && thing.sent.state === act.state;
  // Asked about again, the same answer is one to give.
  const asked = talks.asking.showing(id, act.id);
  if (same && !(asked && !asked.answered)) return;
  const html = kept(act.picture);
  const sent = {
    words: act.words,
    state: act.state,
    ...(html ? { html } : {}),
  };
  const next = { ...thing, sent };
  delete next.ownWords;
  store.saveBoard(id, withThing(board, next));
  const answered = talks.asking.sketchAnswered(id, act.id, act.words);
  void talks.say(
    id,
    answered ? act.words : `On “${thing.title}”: ${act.words}.`,
  );
}

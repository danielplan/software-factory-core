// What the page shows of the conversation about an exploration, a group
// chat of the team, Doodle and the Expert: what was said, Doodle's answer while
// it is written, what Doodle does, how far it got, why it could not answer,
// and what it points at.

import type { DoingKind, KobbleStore, Said } from "@software-factory/core";

import type { CoachMessage } from "../../api.ts";
import type { Step, Talk } from "../../coach/talk.ts";
import { unmarked } from "../../coach/talk-parts.ts";
import { saidSoFar } from "../../kobble/logged-store.ts";

// A message as the page shows it; the owner's words are marked while the
// kobold has not taken them in.
export type Spoken = Said & { waiting?: true };

export type TalkView = {
  messages: Spoken[];
  writing: string | null;
  // What Doodle's build said while Doodle answers: shown after the answer.
  after: Said[];
  // What the explorer does now, as a kind of action: the page has the words
  // for it, in each language.
  doing: DoingKind | null;
  // The step the explorer is at in this turn, from what it reported: 0
  // reading what it was given, 1 learning how the product works, 2 drawing.
  step: Step;
  problem: string | null;
  // The thing the kobold points at, and how many times it pointed (so the
  // page moves there again when it points at the same thing).
  pointed: { thing: string; times: number } | null;
};

// The conversation as shown; `kept` is what was said before the server
// started, when no talk is open yet.
export function viewOf(
  talk: Talk | undefined,
  kept: TalkView["messages"],
  pointed: TalkView["pointed"],
): TalkView {
  if (!talk)
    return {
      messages: kept,
      writing: null,
      after: [],
      doing: null,
      step: 0,
      problem: null,
      pointed: null,
    };
  return {
    messages: talk.messages.map(keptAs),
    writing: talk.writing,
    after: talk.after.map(keptAs),
    doing: talk.doing,
    step: talk.step,
    problem: talk.problem,
    pointed,
  };
}

// Who said it, as conversation.md keeps it and as the talk has it.
const KEPT = {
  coach: "kobold",
  owner: "you",
  tinker: "tinker",
  expert: "expert",
} as const;
const IN_TALK = {
  kobold: "coach",
  you: "owner",
  tinker: "tinker",
  expert: "expert",
} as const;

export function keptAs(message: CoachMessage): Spoken {
  return { ...message, from: KEPT[message.from] };
}

export function inTalk(message: Said): CoachMessage {
  return { ...message, from: IN_TALK[message.from] };
}

// The team's words are in the usage log when said, not once the turn is over:
// shown to the log whenever a talk under way has a new line.
export function saidLogger(store: () => KobbleStore) {
  const shown = new Map<string, number>();
  return (id: string, talk: Talk): void => {
    const said = [...talk.messages, ...talk.after];
    if (shown.get(id) === said.length) return;
    shown.set(id, said.length);
    saidSoFar(
      store(),
      id,
      said.map((one) => keptAs(unmarked(one))),
    );
  };
}

// The talk kept in the exploration's conversation, with Claude Code's id to
// go on with it once the kobold has spoken.
export function talkKept(store: KobbleStore, id: string, talk: Talk): void {
  store.saveConversation(id, {
    session: talk.messages.some((m) => m.from === "coach") ? talk.id : null,
    messages: talk.messages.map((one) => keptAs(unmarked(one))),
  });
}

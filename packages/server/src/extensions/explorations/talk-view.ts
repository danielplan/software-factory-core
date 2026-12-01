// What the page shows of the conversation with the kobold about an
// exploration: what was said, the answer while it is written, what the
// kobold does, how far it got, why it could not answer, and what it points at.

import type { Board, DoingKind } from "@software-factory/core";

import type { Step, Talk } from "../../coach/talk.ts";

export type TalkView = {
  messages: { from: "kobold" | "you"; text: string }[];
  writing: string | null;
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
  board?: Board,
): TalkView {
  const view = shownView(talk, kept, pointed);
  return board ? namedThings(view, board) : view;
}

function shownView(
  talk: Talk | undefined,
  kept: TalkView["messages"],
  pointed: TalkView["pointed"],
): TalkView {
  if (!talk)
    return {
      messages: kept,
      writing: null,
      doing: null,
      step: 0,
      problem: null,
      pointed: null,
    };
  return {
    messages: talk.messages.map((m) => ({
      from: m.from === "coach" ? "kobold" : "you",
      text: m.text,
    })),
    writing: talk.writing,
    doing: talk.doing,
    step: talk.step,
    problem: talk.problem,
    pointed,
  };
}

// The kobold names things by their words, but now and then says an id
// ("In choice-1 you picked…"): the team reads the thing's words instead.
function namedThings(view: TalkView, board: Board): TalkView {
  const names = board.things.flatMap((thing) => {
    const words = nameOf(thing);
    return words ? [{ id: thing.id, words }] : [];
  });
  if (names.length === 0) return view;
  const named = (text: string) =>
    names.reduce(
      (now, { id, words }) =>
        now.replace(new RegExp(`\\b${id}\\b`, "g"), `“${words}”`),
      text,
    );
  return {
    ...view,
    messages: view.messages.map((m) =>
      m.from === "kobold" ? { ...m, text: named(m.text) } : m,
    ),
    writing: view.writing === null ? null : named(view.writing),
  };
}

function nameOf(thing: Board["things"][number]): string | null {
  let words: string | null = null;
  if ("title" in thing && typeof thing.title === "string") words = thing.title;
  else if ("name" in thing && typeof thing.name === "string")
    words = thing.name;
  if (!words) return null;
  return words.length > 50 ? `${words.slice(0, 49)}…` : words;
}

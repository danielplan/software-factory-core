// What the owner said to a card the builder stopped on: the hint that hands
// it back, and the answer shown on it while the builder has it.

import {
  GAVE_UP,
  lastNote,
  ownerSpokeAfter,
  type BoardCard,
} from "./decide.ts";
import {
  OWNING_NOTES,
  readNote,
  isFactory,
  stripMarker,
  type Note,
} from "./protocol.ts";

// The notes after which the owner's word hands a card back to the builder.
const STOPS: readonly Note[] = ["blocked", "question", ...GAVE_UP];

// A card handed back with the owner's hint: in To do, after the builder's
// question or giving up, with a comment from the owner since.
export function handedBack(
  card: Pick<BoardCard, "stage" | "closed" | "thread">,
): boolean {
  if (card.closed || card.stage !== "todo") return false;
  const last = lastNote(card.thread, OWNING_NOTES);
  return (
    last !== null &&
    STOPS.includes(last) &&
    ownerSpokeAfter(card.thread, OWNING_NOTES)
  );
}

// The answer the owner gave a stuck card, while the builder has it: the
// first line of their last words since it stopped, until it stops again or
// is handed over. None otherwise.
export function answerSent(
  card: Pick<BoardCard, "stage" | "closed" | "thread">,
): string | null {
  if (card.closed || (card.stage !== "todo" && card.stage !== "doing"))
    return null;
  const onTheWay: readonly (Note | null)[] = [
    "started",
    "progress",
    "paused",
    "moved-back",
  ];
  const at = card.thread.findLastIndex((m) => {
    const note = readNote(m.body);
    return note !== null && STOPS.includes(note);
  });
  if (at === -1) return null;
  const later = card.thread.slice(at + 1);
  if (
    later.some((m) => readNote(m.body) && !onTheWay.includes(readNote(m.body)))
  )
    return null;
  const said = later.findLast((m) => !isFactory(m.body));
  const line = said ? stripMarker(said.body).trim().split("\n")[0] : "";
  return line ? line.slice(0, 120) : null;
}

// Which cards of the board were handed back, and what each answered card was
// told.
export function ownerWords(board: BoardCard[]): {
  hinted: Set<number>;
  answered: Map<number, string>;
} {
  return {
    hinted: new Set(board.filter(handedBack).map((card) => card.number)),
    answered: new Map(
      board.flatMap((card) => {
        const said = answerSent(card);
        return said ? [[card.number, said] as const] : [];
      }),
    ),
  };
}

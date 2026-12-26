// When the dock goes to the canvas: an exploration the team started on a
// page (chat first) opens its canvas the first time something is drawn,
// chosen or built while they are in the chat. One reopened with things on
// its board stays in the window, and so does one Sprocket handed over.

export function jumpsToCanvas(
  seen: Readonly<{
    chatFirst: boolean;
    // What was on the board when the dock first read it (null: not yet).
    first: number | null;
    now: number;
  }>,
): boolean {
  return seen.chatFirst && seen.first === 0 && seen.now > 0;
}

// What opens the canvas: something Doodle drew, a choice it made, a prototype
// it built. Not the team's own idea, what Doodle heard, notes or the plan,
// which it writes in its first turn and which the chat already says.
const SHOWN = new Set([
  "card",
  "drawing",
  "diagram",
  "sketch",
  "choice",
  "prototype",
]);

export function shownOnBoard(things: readonly { kind: string }[]): number {
  return things.filter((one) => SHOWN.has(one.kind)).length;
}

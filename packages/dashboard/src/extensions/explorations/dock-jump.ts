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

// What Send under an interactive sketch shows: what the sketch holds now,
// else what was sent, else its starting answer. Done (✓ Sent) when that is
// what was sent and no question about it is open again.

export type SketchAnswer = { words: string; state: string };

export function sketchBar(at: {
  // What the sketch said; none before it did.
  answer: SketchAnswer | null;
  sent: SketchAnswer | null;
  starts: string | undefined;
  // A question waits for this sketch's answer.
  open: boolean;
}): { now: SketchAnswer | undefined; done: boolean } {
  const started = at.starts ? { words: at.starts, state: "null" } : undefined;
  const now = at.answer ?? at.sent ?? started;
  const done =
    !at.open &&
    now !== undefined &&
    now.words === at.sent?.words &&
    now.state === at.sent.state;
  return { now, done };
}

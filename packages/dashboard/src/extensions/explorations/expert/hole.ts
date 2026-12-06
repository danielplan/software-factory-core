// What goes wrong in an Expert's point, at most two short sentences
// (expert-said.tsx): its words as
// they are, or, for an older point written as one long text, its first
// sentence, with the rest folded under it.

// How long the hole may be (the server's limit for a new point).
const HOLE_MOST = 140;

export function holeOf(text: string): { hole: string; more: string } {
  const words = text.trim();
  if (words.length <= HOLE_MOST) return { hole: words, more: "" };
  const end = /[.!?](\s|$)/.exec(words);
  if (!end) return { hole: words, more: "" };
  const cut = end.index + 1;
  return { hole: words.slice(0, cut), more: words.slice(cut).trim() };
}

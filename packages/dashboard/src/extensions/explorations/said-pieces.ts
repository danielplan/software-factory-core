// What Doodle said, cut into its words and the steps it took between them
// (said.tsx draws them). The server keeps a step in the words as
// `<!-- step: name | about -->`. The question box (`ask`) is a step the page
// never shows: the question itself is what people see, so a message of old
// conversations, which still hold the mark, reads the same as a new one.

const STEP = /<!-- step: ([a-z_]+)(?: \| ((?:(?!-->).)*?))? -->/;
// Steps kept in the words that the page leaves out.
const HIDDEN = new Set(["ask"]);

export type Step = { name: string; about: string };
export type Piece = { words: string } | { steps: Step[] };

function cut(text: string, shown: (name: string) => boolean): Piece[] {
  const pieces: Piece[] = [];
  const parts = text.split(STEP);
  for (let at = 0; at < parts.length; at += 3) {
    const words = parts[at] ?? "";
    if (words.trim()) pieces.push({ words: words.trim() });
    const name = parts[at + 1];
    if (name === undefined || !shown(name)) continue;
    const step = { name, about: parts[at + 2] ?? "" };
    const last = pieces.at(-1);
    if (last && "steps" in last) last.steps.push(step);
    else pieces.push({ steps: [step] });
  }
  return pieces;
}

// The words and runs of steps to show, in order.
export function piecesOf(text: string): Piece[] {
  return cut(text, (name) => !HIDDEN.has(name));
}

// Whether the text ends with a step (nothing said after it yet), also one
// the page does not show: the turn is not over until the words come.
export function endsWithStep(text: string): boolean {
  const last = cut(text, () => true).at(-1);
  return last !== undefined && "steps" in last;
}

// A turn of only a question keeps the question's words as its message (the
// server never leaves a message empty): the box under it asks the same, so
// the page does not draw the words a second time.
export function withoutQuestion(text: string, question: string): string {
  const [only, ...rest] = piecesOf(text);
  const same = only && "words" in only && only.words === question.trim();
  return same && rest.length === 0 ? "" : text;
}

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

// A turn that said nothing but steps keeps the question's words as its message
// (the server never leaves a message empty), and a turn may also end by
// repeating its question: the box under the message asks the same, so the page
// does not draw that last paragraph a second time, also when it says it a
// little differently (case, punctuation, bold). The steps and all other
// words stay. Only the page changes, not what is kept.
export function withoutQuestion(text: string, question: string): string {
  const asked = looseWords(question);
  const parts = text.split(STEP);
  // The last words (every third part), when no step the page shows follows.
  let at = parts.length - 1;
  while (at > 0 && !parts[at]?.trim() && HIDDEN.has(parts[at - 2] ?? ""))
    at -= 3;
  const paragraphs = (parts[at] ?? "").trimEnd().split(/\n[^\S\n]*\n/);
  if (!asked || looseWords(paragraphs.pop() ?? "") !== asked) return text;
  parts[at] = paragraphs.join("\n\n");
  return rejoin(parts);
}

// Only the words of a line, to tell whether two lines ask the same: no case,
// no marks around or between them (bold, quotes, ?, !), one space between.
function looseWords(line: string): string {
  return line
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// What `split(STEP)` cut apart, put together again.
function rejoin(parts: string[]): string {
  let text = parts[0] ?? "";
  for (let at = 1; at < parts.length; at += 3) {
    const about = parts[at + 1] === undefined ? "" : ` | ${parts[at + 1]}`;
    text += `<!-- step: ${parts[at]}${about} -->${parts[at + 2] ?? ""}`;
  }
  return text;
}

// How many boxes a Mermaid diagram draws, counted from its text, so a
// diagram too big to read on the board or in the spec is refused at the
// source and the kobold draws two smaller ones instead. The count reads the
// boxes each kind of diagram defines (a flowchart's and a state diagram's
// nodes, a sequence's participants, an entity diagram's tables, a mind
// map's ideas, a class diagram's classes); a kind it does not know counts
// none, so nothing is refused by mistake.

import { Refused } from "../../refused.ts";

// The most boxes a diagram may have: a dozen.
export const MOST_DIAGRAM_BOXES = 12;

// Words, ids and labels as Mermaid writes them: letters of any language,
// digits, _ and -.
const ID = /^[\p{L}\p{N}_][\p{L}\p{N}_-]*$/u;
const isId = (word: string | undefined): word is string =>
  word !== undefined && ID.test(word);

// The diagram's lines, without comments (%% …, directives too) and blank
// lines.
function linesOf(text: string): string[] {
  return text
    .split("\n")
    .map((line) => (line.split("%%")[0] ?? "").trim())
    .filter(Boolean);
}

// A line's words, without what is in quotes.
const wordsOf = (line: string) =>
  line
    .replace(/"[^"]*"/g, " ")
    .split(/\s+/)
    .filter(Boolean);

// Text in quotes, on arrows (|…|) and in a shape's brackets taken out, so
// only ids and arrows are left ("A[Long label]" → "A").
function withoutLabels(line: string): string {
  let rest = line.replace(/"[^"]*"/g, "").replace(/\|[^|]*\|/g, "");
  for (;;) {
    const next = rest.replace(/\[[^[\]]*\]|\([^()]*\)|\{[^{}]*\}/g, "");
    if (next === rest) break;
    rest = next;
  }
  // An asymmetric shape: A>label].
  return rest.replace(/>[^\]>]*\]/g, "");
}

// An arrow or a line between boxes, kept when split on.
const ARROW = /(<?(?:[-=.]{2,}|~~~)(?:[>ox](?=\s)|>)?)/;
// An arrow's start with words in it: A -- yes --> B.
const OPENS = new Set(["--", "==", "-."]);

// The ids in one statement of a flowchart: each at an end of an arrow,
// without the words written in the middle of one.
function flowIds(statement: string): string[] {
  const parts = statement.split(ARROW);
  const ids: string[] = [];
  for (let at = 0; at < parts.length; at += 2) {
    const before = parts[at - 1];
    if (before && OPENS.has(before) && parts[at + 1]) continue;
    ids.push(...(parts[at] ?? "").split("&"));
  }
  return ids.map((one) =>
    one
      .replace(/:::[\w-]+/g, "")
      .replace(/@$/, "")
      .trim(),
  );
}

const FLOW_SKIPPED =
  /^(flowchart|graph|subgraph|end|direction|classDef|class|style|linkStyle|click|accTitle|accDescr|title)\b/;

// A flowchart's (or graph's) boxes: each id that stands alone or at an end
// of an arrow, once.
function flowBoxes(lines: string[]): Set<string> {
  const plain = lines
    .slice(1)
    .filter((line) => !FLOW_SKIPPED.test(line))
    .flatMap((line) => withoutLabels(line).split(";"));
  return new Set(plain.flatMap(flowIds).filter(isId));
}

const STATE_SKIPPED =
  /^(stateDiagram|direction|note|end note|classDef|class|style|accTitle|accDescr|title|\}|---)/;

// A state diagram's states: those named in a state line or at an end of
// an arrow; the start and the end ([*]) are not boxes.
function stateIds(line: string): string[] {
  const words = wordsOf(line);
  if (words[0] === "state") {
    const as = words.indexOf("as");
    return [words[as < 0 ? 1 : as + 1] ?? ""];
  }
  return (line.split(":")[0] ?? "")
    .split("-->")
    .map((one) => one.replace(/:::[\w-]+/g, "").trim());
}

function stateBoxes(lines: string[]): Set<string> {
  const ids = lines
    .slice(1)
    .filter((line) => !STATE_SKIPPED.test(line))
    .flatMap(stateIds);
  return new Set(ids.filter(isId));
}

// A sequence's participants: declared, or met in a message.
function sequenceIds(line: string): string[] {
  const words = wordsOf(line);
  if (words[0] === "participant" || words[0] === "actor")
    return [words[1] ?? ""];
  const colon = line.indexOf(":");
  if (colon < 0) return [];
  const ends = line
    .slice(0, colon)
    .split(/<?<?--?(?:>>|>|x|\))[+-]?/)
    .map((one) => one.trim());
  return ends.length === 2 ? ends : [];
}

// An entity diagram's tables: those with fields or in a relation; a class
// diagram's classes: declared or in a relation.
function relationIds(line: string, declared: string): string[] {
  const words = wordsOf(line.split(":")[0] ?? "");
  if (words[0] === declared) return [words[1] ?? ""];
  if (words.at(-1) === "{") return [words[0] ?? ""];
  const relation = words[1] ?? "";
  return relation.includes("--") || relation.includes("..")
    ? [words[0] ?? "", words[2] ?? ""]
    : [];
}

const relationBoxes = (lines: string[], declared: string) =>
  new Set(
    lines
      .slice(1)
      .flatMap((line) => relationIds(line, declared))
      .map((one) => one.replace(/\{$/, ""))
      .filter(isId),
  );

// The boxes a diagram's text draws.
export function boxesIn(diagram: string): number {
  const lines = linesOf(diagram);
  const kind = wordsOf(lines[0] ?? "")[0] ?? "";
  switch (kind) {
    case "flowchart":
    case "graph":
      return flowBoxes(lines).size;
    case "stateDiagram":
    case "stateDiagram-v2":
      return stateBoxes(lines).size;
    case "sequenceDiagram":
      return new Set(lines.slice(1).flatMap(sequenceIds).filter(isId)).size;
    case "erDiagram":
      return relationBoxes(lines, "entity").size;
    case "classDiagram":
      return relationBoxes(lines, "class").size;
    case "mindmap":
      // Each line after the first is an idea.
      return lines.length - 1;
    default:
      return 0;
  }
}

// The diagram, or refused when it has more boxes than read well, with
// what to do.
export function checkBoxes(diagram: string): string {
  const boxes = boxesIn(diagram);
  if (boxes > MOST_DIAGRAM_BOXES)
    throw new Refused(
      `This diagram has ${String(boxes)} boxes; a diagram has at most ${String(MOST_DIAGRAM_BOXES)}, so it reads whole. Split it into two diagrams (for example one per part or stage), or fold steps together into fewer boxes.`,
    );
  return diagram;
}

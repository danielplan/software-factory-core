// What goes into the spec beside the plan's lines: the pictures older plans
// carry (Mermaid blocks, which GitHub draws too), the drawings on the board
// (a Mermaid diagram as a block; a drawing in HTML as its labels and the
// spots still open, since an issue cannot draw it), and the choices the team
// decided, each with its trade-offs as a table and its sources, so the
// builder sees why.

import {
  type Board,
  type PlanCard,
  type PlanPicture,
  type Thing,
} from "@software-factory/core";

import { answerWords } from "./choice-modes.ts";
import { drawingWords } from "./drawing-words.ts";

type Area = PlanPicture["area"];
type Choice = Extract<Thing, { kind: "choice" }>;

export const picturesOf = (card: PlanCard, area: string) =>
  (card.pictures ?? []).filter((one) => one.area === area);

// A part's pictures, as the kobold reads the card.
export function picturesLine(card: PlanCard, area: Area): string[] {
  const titles = picturesOf(card, area).map((one) => `“${one.title}”`);
  if (titles.length > 0) return [`  pictures: ${titles.join(", ")}`];
  return [];
}

// A part's pictures, as the spec carries them.
export function picturesSpec(card: PlanCard, area: string): string[] {
  return picturesOf(card, area).flatMap((one) => [
    "",
    `**${one.title}**`,
    "",
    "```mermaid",
    one.diagram,
    "```",
  ]);
}

const cell = (words: string) => words.replace(/\|/g, "\\|").replace(/\n/g, " ");

// A decided choice: its question, the answer, the trade-offs (the chosen
// option marked) and where its facts came from.
function decisionSpec(choice: Choice): string[] {
  const chosen = (key: string) => key === choice.chosen;
  const head = choice.options.map(
    (o) => `${o.key} · ${cell(o.name)}${chosen(o.key) ? " ✓" : ""}`,
  );
  const rows = (choice.points ?? []).map(
    (point) =>
      `| ${cell(point.label)} | ${choice.options.map((o) => cell(point.cells[o.key] ?? "—")).join(" | ")} |`,
  );
  const table =
    rows.length > 0
      ? [
          "",
          `| | ${head.join(" | ")} |`,
          `|---|${head.map(() => "---").join("|")}|`,
          ...rows,
        ]
      : [];
  const sources = (choice.sources ?? []).map(
    (one) => `- [${one.title}](${one.url}) (read ${one.checked})`,
  );
  const answer = choice.chosen
    ? (choice.options.find((o) => chosen(o.key))?.name ?? choice.chosen)
    : (answerWords(choice) ?? "");
  return [
    "",
    `**${choice.title}** ${answer}`,
    ...table,
    ...(sources.length > 0 ? ["", ...sources] : []),
  ];
}

// The choices the team decided on the board, for the spec.
export function decisionsSpec(board: Board | undefined): string[] {
  const decided = (board?.things ?? []).filter(
    (one): one is Choice =>
      one.kind === "choice" &&
      (one.chosen !== null || answerWords(one) !== null),
  );
  if (decided.length === 0) return [];
  return ["### Decisions", ...decided.flatMap(decisionSpec), ""];
}

// The board's drawings, for the spec: each diagram as Mermaid, each other
// drawing in words (its labels and what is still open).
export function drawingsSpec(board: Board | undefined): string[] {
  const things = (board?.things ?? []).flatMap((one) => {
    if (one.kind === "diagram")
      return ["", `**${one.title}**`, "", "```mermaid", one.diagram, "```"];
    if (one.kind === "drawing")
      return ["", `**${one.title}**: ${drawingWords(one.drawing)}`];
    return [];
  });
  return things.length > 0 ? ["### Drawings on the board", ...things, ""] : [];
}

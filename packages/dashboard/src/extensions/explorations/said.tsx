// What the kobold said, with the steps it took between its words: each step
// a small grey line where it happened; three or more in a row fold into one
// line ("4 steps") that opens (shadcn AI Elements' Task pattern). The
// server keeps a step in the words as `<!-- step: name -->`.

import { useTranslation } from "react-i18next";

import { Task, TaskItem } from "@/components/ai-elements/task";
import { Markdown } from "@/components/markdown";

const STEP = /<!-- step: ([a-z_]+) -->/;
const FOLDED_FROM = 3;

type Piece = { words: string } | { steps: string[] };

// The words and runs of steps, in order.
export function piecesOf(text: string): Piece[] {
  const pieces: Piece[] = [];
  text.split(STEP).forEach((part, at) => {
    const last = pieces.at(-1);
    if (at % 2 === 1) {
      if (last && "steps" in last) last.steps.push(part);
      else pieces.push({ steps: [part] });
    } else if (part.trim()) pieces.push({ words: part.trim() });
  });
  return pieces;
}

// Whether the text ends with a step (nothing said after it yet).
export function endsWithStep(text: string): boolean {
  const last = piecesOf(text).at(-1);
  return last !== undefined && "steps" in last;
}

export function Said({ text }: Readonly<{ text: string }>) {
  return (
    <div className="grid gap-2">
      {piecesOf(text).map((piece, at) =>
        "words" in piece ? (
          <Markdown key={at} text={piece.words} />
        ) : (
          <Steps key={at} steps={piece.steps} />
        ),
      )}
    </div>
  );
}

function Steps({ steps }: Readonly<{ steps: string[] }>) {
  const { t } = useTranslation();
  const words: Record<string, string> = t("explore.steps", {
    returnObjects: true,
  });
  return (
    <Task
      title={t("explore.steps.count", { count: steps.length })}
      folded={steps.length >= FOLDED_FROM}
    >
      {steps.map((step, at) => (
        <TaskItem key={at}>{words[step] ?? words["other"]}</TaskItem>
      ))}
    </Task>
  );
}

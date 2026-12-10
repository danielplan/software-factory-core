// What the kobold said, with the steps it took between its words: each step
// a small line with an icon, what it did and what it was about ("Read the
// product's code · checkout.tsx"), after shadcn's AI Elements Task. While
// it works its steps stay open, the newest shimmering; once it has said
// more, three or more in a row fold into one line ("4 steps") that opens.
// The server keeps a step in the words as `<!-- step: name | about -->`.

import { useTranslation } from "react-i18next";

import { Task, TaskItem } from "@/components/ai-elements/task";
import { Markdown } from "@/components/markdown";

import { stepIcon } from "./step-icons";

const STEP = /<!-- step: ([a-z_]+)(?: \| ((?:(?!-->).)*?))? -->/;
const FOLDED_FROM = 3;

type Step = { name: string; about: string };
type Piece = { words: string } | { steps: Step[] };

// The words and runs of steps, in order.
export function piecesOf(text: string): Piece[] {
  const pieces: Piece[] = [];
  const parts = text.split(STEP);
  for (let at = 0; at < parts.length; at += 3) {
    const words = parts[at] ?? "";
    if (words.trim()) pieces.push({ words: words.trim() });
    const name = parts[at + 1];
    if (name === undefined) continue;
    const step = { name, about: parts[at + 2] ?? "" };
    const last = pieces.at(-1);
    if (last && "steps" in last) last.steps.push(step);
    else pieces.push({ steps: [step] });
  }
  return pieces;
}

// Whether the text ends with a step (nothing said after it yet).
export function endsWithStep(text: string): boolean {
  const last = piecesOf(text).at(-1);
  return last !== undefined && "steps" in last;
}

export function Said({
  text,
  live = false,
}: Readonly<{ text: string; live?: boolean }>) {
  const pieces = piecesOf(text);
  return (
    <div className="grid gap-2">
      {pieces.map((piece, at) =>
        "words" in piece ? (
          <Markdown key={at} text={piece.words} />
        ) : (
          <Steps
            key={at}
            steps={piece.steps}
            live={live && at === pieces.length - 1}
          />
        ),
      )}
    </div>
  );
}

function Steps({ steps, live }: Readonly<{ steps: Step[]; live: boolean }>) {
  const { t } = useTranslation();
  const words: Record<string, string> = t("explore.steps", {
    returnObjects: true,
  });
  return (
    <Task
      title={t("explore.steps.count", { count: steps.length })}
      folded={!live && steps.length >= FOLDED_FROM}
    >
      {steps.map((step, at) => {
        const Icon = stepIcon(step.name);
        return (
          <TaskItem
            key={at}
            icon={<Icon />}
            about={step.about}
            running={live && at === steps.length - 1}
          >
            {words[step.name] ?? words["other"]}
          </TaskItem>
        );
      })}
    </Task>
  );
}

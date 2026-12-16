// What the kobold said, with the steps it took between its words: each step
// a small line with an icon, what it did and what it was about ("Read the
// product's code · checkout.tsx"), after shadcn's AI Elements Task. While
// it works its steps stay open, the newest shimmering; once it has said
// more, three or more in a row fold into one line ("4 steps") that opens.
// The server keeps a step in the words as `<!-- step: name | about -->`
// (said-pieces.ts cuts them apart; the question box's step is never drawn).

import { useTranslation } from "react-i18next";

import { Task, TaskItem } from "@/components/ai-elements/task";
import { Markdown } from "@/components/markdown";

import { endsWithStep, piecesOf, type Step } from "./said-pieces";
import { stepIcon } from "./step-icons";

const FOLDED_FROM = 3;

export function Said({
  text,
  live = false,
}: Readonly<{ text: string; live?: boolean }>) {
  const pieces = piecesOf(text);
  // A message of only a question (its step is not shown) has no words here.
  if (pieces.length === 0) return null;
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
  const words: Record<string, string> = t("steps", {
    returnObjects: true,
  });
  return (
    <Task
      title={t("steps.count", { count: steps.length })}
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

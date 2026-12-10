// A spot in a drawing still open for the team: a small question card right
// where it is open, the question and two or three answers to click, and
// Other… that starts their words in the chat (the board is only clicked).
// Dashed, like an empty slot still to fill; once answered, the drawing is
// redrawn with it.

import { CircleDashed } from "lucide-react";
import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

type Open = { question: string; answers: string[] };

export type OpenAnswers = {
  answer: (question: string, answer: string) => void;
  other: (question: string) => void;
};

export const OpenContext = createContext<OpenAnswers>({
  answer: () => {},
  other: () => {},
});

const CHIP =
  "nodrag rounded-[8px] bg-card px-2 py-1 text-left text-[11.5px] leading-snug font-medium shadow-[0_0_0_1px_var(--tint-line)] hover:bg-wash hover:text-blue";

export function OpenQuestion({
  open,
  className,
}: Readonly<{ open: Open | undefined; className?: string }>) {
  const t = useTranslation().t;
  const on = useContext(OpenContext);
  if (!open) return null;
  return (
    <div
      className={cn(
        "grid gap-1.5 rounded-[10px] border border-dashed border-blue/40 bg-tint px-2.5 py-2",
        className,
      )}
    >
      <span className="flex items-start gap-1.5 text-[12px] leading-snug font-semibold text-foreground">
        <CircleDashed
          aria-hidden
          className="mt-px size-3.5 flex-none text-blue"
        />
        {open.question}
      </span>
      <span className="grid gap-1">
        {open.answers.map((answer) => (
          <button
            key={answer}
            type="button"
            className={cn(CHIP, "text-foreground")}
            onClick={() => {
              on.answer(open.question, answer);
            }}
          >
            {answer}
          </button>
        ))}
        <button
          type="button"
          className={cn(CHIP, "text-label")}
          onClick={() => {
            on.other(open.question);
          }}
        >
          {t("explore.drawing.other")}
        </button>
      </span>
    </div>
  );
}

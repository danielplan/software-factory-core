// A card's question about its goal, at the top of its exploration: the
// question, what was found while building, and the suggested answer, to
// change and agree on. Agreed, the card goes on with it. Talking it over
// first is the conversation beside it.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

// The question, while the exploration is open.
export function QuestionStrip({
  page,
  press,
  pending,
}: Readonly<{
  page: ExplorationPage;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const { question, status } = page.exploration;
  if (!question || status !== "exploring") return null;
  return (
    <GoalQuestion
      question={question}
      pending={pending === "agree"}
      onAgree={(goal) => {
        press("agree", { goal });
      }}
    />
  );
}

function GoalQuestion({
  question,
  pending,
  onAgree,
}: Readonly<{
  question: NonNullable<ExplorationPage["exploration"]["question"]>;
  // The button's work runs now.
  pending: boolean;
  onAgree: (goal: string) => void;
}>) {
  const t = useTranslation().t;
  const [goal, setGoal] = useState(question.suggested);
  return (
    <section
      aria-label={t("explore.goal.title", { number: question.card })}
      className="max-h-[50dvh] flex-none overflow-y-auto border-b border-border bg-card px-6 py-4 max-sm:px-4"
    >
      <div className="mx-auto grid max-w-[700px] gap-2.5 text-[14px]">
        <span className="text-[12.5px] font-semibold text-muted-foreground">
          {t("explore.goal.title", { number: question.card })}
        </span>
        <h2 className="m-0 text-[17px] font-semibold break-words">
          {question.ask}
        </h2>
        {question.found && (
          <p className="m-0 break-words whitespace-pre-line">
            <span className="block text-[12.5px] font-semibold text-muted-foreground">
              {t("explore.goal.found")}
            </span>
            {question.found}
          </p>
        )}
        <label className="grid gap-1">
          <span className="text-[12.5px] font-semibold text-muted-foreground">
            {t("explore.goal.suggested")}
          </span>
          <Textarea
            value={goal}
            onChange={(event) => {
              setGoal(event.target.value);
            }}
          />
        </label>
        <div>
          <Button
            size="pill-sm"
            busy={pending}
            disabled={pending || goal.trim() === ""}
            onClick={() => {
              onAgree(goal);
            }}
          >
            {t("explore.goal.agree")}
          </Button>
        </div>
      </div>
    </section>
  );
}

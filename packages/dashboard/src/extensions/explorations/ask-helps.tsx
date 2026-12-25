// The two helps under Doodle's question (ask-widget.tsx).

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import type { Ask } from "./ask-words";

type Answers = Extract<Ask, { kind: "answers" }>;

// Under the answers: "What do you mean?" asks Doodle to say it again, and
// "What would you do?" shows its pick with "Do that"; with no pick of its own
// it is asked.
export function AskHelps({
  id,
  ask,
  take,
}: Readonly<{ id: string; ask: Answers; take: (label: string) => void }>) {
  const t = useTranslation().t;
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const pick = ask.chips.find((chip) => chip.label === ask.recommended);
  const say = (text: string) => {
    setProblem(null);
    post("/api/kobble/explorations/say", { id, text, attached: [] }).catch(
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="grid max-w-[440px] gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        <Button
          variant="ring"
          size="pill-sm"
          onClick={() => {
            say(t("chat.ask.whatDoYouMean"));
          }}
        >
          {t("chat.ask.whatDoYouMean")}
        </Button>
        <Button
          variant="ring"
          size="pill-sm"
          aria-expanded={pick ? shown : undefined}
          onClick={() => {
            if (pick) setShown(!shown);
            else say(t("chat.ask.whatWouldYouDo"));
          }}
        >
          {t("chat.ask.whatWouldYouDo")}
        </Button>
      </div>
      {pick && shown && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <p className="m-0 min-w-0 flex-1">
            {t("chat.ask.iWouldTake", { label: pick.label })}
            {pick.line && (
              <span className="block text-muted-foreground">{pick.line}</span>
            )}
          </p>
          <Button
            size="pill-sm"
            onClick={() => {
              take(pick.label);
            }}
          >
            {t("chat.ask.doThat")}
          </Button>
        </div>
      )}
      {problem && (
        <p role="alert" className="text-xs text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}

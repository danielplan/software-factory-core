// The helps under Doodle's question (ask-widget.tsx), behind one quiet
// "Not sure?".

import { CircleHelp, CircleQuestionMark, Lightbulb, Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import type { Ask } from "./ask-words";
import { askExpert } from "./expert/ask-expert";
import { ExpertHead } from "./expert/expert-head";

type Answers = Extract<Ask, { kind: "answers" }>;

// Under the answers: "Not sure?" opens "What do you mean?", which asks Doodle to say it again, and
// "What would you do?" shows its pick with "Do that"; with no pick of its own
// it is asked. "What does the Expert think?" is asked without a word in the
// person's name, and what it says comes under the answers.
export function AskHelps({
  id,
  ask,
  asked,
  take,
}: Readonly<{
  id: string;
  ask: Answers;
  // The Expert was asked about it already.
  asked: boolean;
  take: (label: string) => void;
}>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const say = (text: string) => {
    setProblem(null);
    post("/api/kobble/explorations/say", { id, text, attached: [] }).catch(
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="grid max-w-[440px] justify-items-start gap-1.5">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
      >
        <CircleHelp aria-hidden />
        {t("chat.ask.notSure")}
      </Button>
      {open && (
        <Helps
          ask={ask}
          say={say}
          take={take}
          think={
            asked
              ? null
              : () => {
                  setProblem(null);
                  askExpert(id, {
                    words: t("expert.askQuestion", { question: ask.question }),
                    ask: ask.id,
                  }).catch((error: unknown) => {
                    setProblem(messageOf(error));
                  });
                }
          }
        />
      )}
      {problem && (
        <p role="alert" className="text-xs text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}

function Helps({
  ask,
  say,
  take,
  think,
}: Readonly<{
  ask: Answers;
  say: (text: string) => void;
  take: (label: string) => void;
  think: (() => void) | null;
}>) {
  const t = useTranslation().t;
  const [shown, setShown] = useState(false);
  const pick = ask.chips.find((chip) => chip.label === ask.recommended);
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <Button
          variant="ring"
          size="sm"
          onClick={() => {
            say(t("chat.ask.whatDoYouMean"));
          }}
        >
          <CircleQuestionMark aria-hidden />
          {t("chat.ask.whatDoYouMean")}
        </Button>
        <Button
          variant="ring"
          size="sm"
          aria-expanded={pick ? shown : undefined}
          onClick={() => {
            if (pick) setShown(!shown);
            else say(t("chat.ask.whatWouldYouDo"));
          }}
        >
          <Lightbulb aria-hidden />
          {t("chat.ask.whatWouldYouDo")}
        </Button>
        {think && (
          <Button variant="ring" size="sm" onClick={think}>
            <ExpertHead />
            {t("expert.think")}
          </Button>
        )}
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
            size="sm"
            onClick={() => {
              take(pick.label);
            }}
          >
            <Check aria-hidden />
            {t("chat.ask.doThat")}
          </Button>
        </div>
      )}
    </>
  );
}

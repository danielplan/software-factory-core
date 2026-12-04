// A quick question of Doodle's under its message (decision 0028): a few
// short answers to tap (Suggestion) or a statement to confirm
// (Confirmation), and always "Own words…", which puts the cursor in the
// chat's box. A tap sends a normal message of the person's; then it folds
// to what was picked, or to "answered in your own words" once they wrote
// something else. It cannot be answered twice.

import { Check, PenLine } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import {
  Confirmation,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationTitle,
} from "@/components/ai-elements/confirmation";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Button } from "@/components/ui/button";

import { type Ask, foldedWords, pickedWords } from "./ask-words";

type Answers = Extract<Ask, { kind: "answers" }>;

export function AskWidget({
  id,
  ask,
  onOwnWords,
}: Readonly<{ id: string; ask: Ask; onOwnWords: () => void }>) {
  if (ask.answered) return <Folded ask={ask} />;
  return ask.kind === "answers" ? (
    <AnswersAsk id={id} ask={ask} onOwnWords={onOwnWords} />
  ) : (
    <ConfirmAsk id={id} ask={ask} onOwnWords={onOwnWords} />
  );
}

// Sends the tap: what was picked, and the words that go to the chat.
function useAnswer(id: string, ask: Ask) {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const answer = (picked: string[], text: string) => {
    setSending(true);
    setProblem(null);
    post("/api/kobble/explorations/answer", {
      id,
      ask: ask.id,
      picked,
      text,
    }).then(
      () => {
        setSending(false);
      },
      (error: unknown) => {
        setSending(false);
        setProblem(messageOf(error));
      },
    );
  };
  return { sending, problem, answer };
}

function AnswersAsk({
  id,
  ask,
  onOwnWords,
}: Readonly<{ id: string; ask: Answers; onOwnWords: () => void }>) {
  const t = useTranslation().t;
  const { sending, problem, answer } = useAnswer(id, ask);
  const [ticked, setTicked] = useState<string[]>([]);
  const several = ask.several === true;
  const pick = (label: string) => {
    if (!several) {
      answer([label], pickedWords(ask, [label]));
      return;
    }
    setTicked((was) =>
      was.includes(label)
        ? was.filter((one) => one !== label)
        : [...was, label],
    );
  };
  return (
    <div className="grid gap-1.5" aria-label={ask.question}>
      <Suggestions>
        {ask.chips.map((chip) => (
          <Suggestion
            key={chip.label}
            disabled={sending}
            aria-pressed={several ? ticked.includes(chip.label) : undefined}
            className={
              several && ticked.includes(chip.label)
                ? "border-blue bg-blue/10"
                : undefined
            }
            onClick={() => {
              pick(chip.label);
            }}
          >
            <span className="grid gap-0.5">
              <span>{chip.label}</span>
              {chip.line && (
                <span className="text-[11px] font-normal text-muted-foreground">
                  {chip.line}
                </span>
              )}
            </span>
          </Suggestion>
        ))}
        <Suggestion variant="ghost" disabled={sending} onClick={onOwnWords}>
          <PenLine aria-hidden className="size-3.5" />
          {t("chat.ask.ownWords")}
        </Suggestion>
      </Suggestions>
      {several && (
        <Button
          type="button"
          size="sm"
          variant="blue"
          className="justify-self-start"
          disabled={sending || ticked.length === 0}
          onClick={() => {
            answer(ticked, pickedWords(ask, ticked));
          }}
        >
          {t("chat.ask.send", { count: ticked.length })}
        </Button>
      )}
      {problem && (
        <p role="alert" className="text-xs text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}

function ConfirmAsk({
  id,
  ask,
  onOwnWords,
}: Readonly<{
  id: string;
  ask: Extract<Ask, { kind: "confirm" }>;
  onOwnWords: () => void;
}>) {
  const t = useTranslation().t;
  const { sending, problem, answer } = useAnswer(id, ask);
  return (
    <Confirmation>
      <ConfirmationTitle
        title={ask.statement}
        description={ask.goal ? t("chat.ask.goal") : undefined}
      />
      <ConfirmationActions>
        <ConfirmationAction
          variant="blue"
          disabled={sending}
          onClick={() => {
            answer(["yes"], t("chat.ask.yes"));
          }}
        >
          <Check aria-hidden />
          {t("chat.ask.yes")}
        </ConfirmationAction>
        <ConfirmationAction
          variant="outline"
          disabled={sending}
          onClick={onOwnWords}
        >
          {t("chat.ask.change")}
        </ConfirmationAction>
      </ConfirmationActions>
      {problem && (
        <p role="alert" className="basis-full text-xs text-destructive">
          {problem}
        </p>
      )}
    </Confirmation>
  );
}

// Answered: what was picked, or that they said it in their own words.
function Folded({ ask }: Readonly<{ ask: Ask }>) {
  const t = useTranslation().t;
  const answered = ask.answered;
  if (!answered) return null;
  const words = foldedWords(ask, answered, t);
  return (
    <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
      <Check aria-hidden className="size-3.5" />
      {words}
    </p>
  );
}

// A quick question of Doodle's under its message (decisions 0029, 0044):
// the question, then a few short answers to tap, one per row (Choices), or a statement to
// confirm (Confirmation, where "Change it" puts the cursor in the chat's
// box). "Own words…" is written in the last row and sent as a message. A
// tap sends a normal message of the person's; then it folds to what was
// picked, or to "answered in your own words" once they wrote something
// else. It cannot be answered twice.

import { Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import {
  Confirmation,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationTitle,
} from "@/components/ai-elements/confirmation";
import { ChoiceIconOf } from "@/components/ai-elements/choice-icons";
import { Choices } from "@/components/ai-elements/choices";

import { heardChoices, heardYes } from "@/lib/voice/heard-choice";

import { type Ask, foldedWords, pickedWords } from "./ask-words";
import { useHeardInCall } from "./talk-call";

type Answers = Extract<Ask, { kind: "answers" }>;

export function AskWidget({
  id,
  ask,
  onOwnWords,
}: Readonly<{ id: string; ask: Ask; onOwnWords: () => void }>) {
  if (ask.answered) return <Folded ask={ask} />;
  return ask.kind === "answers" ? (
    <AnswersAsk id={id} ask={ask} />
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

function AnswersAsk({ id, ask }: Readonly<{ id: string; ask: Answers }>) {
  const { sending, problem, answer } = useAnswer(id, ask);
  const [writing, setWriting] = useState<string | null>(null);
  const heard = useHeardInCall();
  const labels = ask.chips.map((chip) => chip.label);
  const own = (text: string) => {
    setWriting(null);
    post("/api/kobble/explorations/say", { id, text, attached: [] }).catch(
      (error: unknown) => {
        setWriting(messageOf(error));
      },
    );
  };
  return (
    <div className="grid gap-1.5">
      {/* The question shows above its answers: they never stand alone. */}
      <p className="max-w-[440px] text-[14px] leading-[1.45] font-medium text-[#0a0a0a]">
        {ask.question}
      </p>
      <Choices
        keys
        several={ask.several === true}
        lit={
          heard === null
            ? null
            : heardChoices(heard, labels, ask.several === true)
        }
        disabled={sending}
        choices={ask.chips.map((chip) => ({
          label: chip.label,
          line: chip.line,
          icon: chip.icon ? <ChoiceIconOf icon={chip.icon} /> : undefined,
        }))}
        onAnswer={(picked) => {
          answer(picked, pickedWords(ask, picked));
        }}
        onOwnWords={own}
      />
      {(problem ?? writing) && (
        <p role="alert" className="text-xs text-destructive">
          {problem ?? writing}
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
  const heard = useHeardInCall();
  const { sending, problem, answer } = useAnswer(id, ask);
  return (
    <Confirmation>
      <ConfirmationTitle label={t("chat.ask.isRight")} title={ask.statement} />
      <ConfirmationActions>
        <ConfirmationAction
          kind="send"
          disabled={sending}
          className={
            heard !== null && heardYes(heard)
              ? "ring-2 ring-[#c7cbfb] ring-offset-1"
              : undefined
          }
          onClick={() => {
            answer(["yes"], t("chat.ask.yes"));
          }}
        >
          <Check aria-hidden />
          {t("chat.ask.yes")}
        </ConfirmationAction>
        <ConfirmationAction
          kind="quiet"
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

// Answered: a quiet "Answered" (what was picked is the person's message
// under it); a statement confirmed stays, quietly, so what was agreed is
// still read.
function Folded({ ask }: Readonly<{ ask: Ask }>) {
  const t = useTranslation().t;
  if (!ask.answered) return null;
  return (
    <div className="grid gap-2">
      {ask.kind === "confirm" && (
        <p className="border-l-2 border-[#e5e7eb] py-px pl-2.5 text-[13px] text-[#374151]">
          {ask.statement}
        </p>
      )}
      <p className="flex items-center gap-1.5 text-[12px] text-[#9ca3af]">
        <Check aria-hidden className="size-[13px] text-[#16a34a]" />
        {foldedWords(t)}
      </p>
    </div>
  );
}

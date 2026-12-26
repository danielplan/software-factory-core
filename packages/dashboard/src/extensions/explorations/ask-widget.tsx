// Doodle's question box under its message (decisions 0029, 0044, 0110): the
// question, then two or three short answers to tap (Choices), or what they'll
// get (Confirmation, with Hand off and Change something, which puts the
// cursor in the chat's box). Their own words are set apart and sent as a
// message. A tap sends a normal message of the person's; the question then
// stays readable with what was picked, which the last question lets them
// change. A question only a sketch answers has no box here.

import { Check, Pencil } from "lucide-react";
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
import { ChatStatus } from "@/components/ai-elements/chat";
import { ANSWER, Choices, NUMBER } from "@/components/ai-elements/choices";

import { cn } from "@/lib/utils";
import { heardChoices, heardYes } from "@/lib/voice/heard-choice";

import { AskHelps } from "./ask-helps";
import { type Ask, foldedWords, pickedWords } from "./ask-words";
import { useHeardInCall } from "./talk-call";

type Answers = Extract<Ask, { kind: "answers" }>;

export function AskWidget({
  id,
  ask,
  working = false,
  last = false,
  onOwnWords,
}: Readonly<{
  id: string;
  ask: Ask;
  // Doodle already shows as working in the chat (its own line).
  working?: boolean;
  // The last question asked: its answer may still be changed.
  last?: boolean;
  onOwnWords: () => void;
}>) {
  // Answered in the sketch: there is nothing to tap here.
  if (ask.kind === "sketch") return null;
  if (ask.kind === "answers")
    return (
      <AnswersAsk
        // A new answer starts it afresh.
        key={JSON.stringify(ask.answered ?? null)}
        id={id}
        ask={ask}
        working={working}
        last={last}
      />
    );
  if (ask.answered) return <Folded ask={ask} />;
  if (ask.kind === "ready")
    return <ReadyAsk id={id} ask={ask} onOwnWords={onOwnWords} />;
  // Older chats: a statement to confirm, or a result with picks, nobody
  // answers any more.
  return null;
}

// Sends the tap: what was picked, and the words that go to the chat. What
// was picked stays sent after the server took it: the question folds to it
// once it arrives, and only a refusal frees the answers again.
function useAnswer(id: string, ask: Ask) {
  const [sent, setSent] = useState<string[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const answer = (picked: string[], text: string, change = false) => {
    setSent(picked);
    setProblem(null);
    post("/api/kobble/explorations/answer", {
      id,
      ask: ask.id,
      picked,
      text,
      change,
    }).catch((error: unknown) => {
      setSent(null);
      setProblem(messageOf(error));
    });
  };
  return { sent, problem, answer, setSent };
}

function AnswersAsk({
  id,
  ask,
  working,
  last,
}: Readonly<{ id: string; ask: Answers; working: boolean; last: boolean }>) {
  const t = useTranslation().t;
  const { sent, problem, answer, setSent } = useAnswer(id, ask);
  const [writing, setWriting] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);
  const heard = useHeardInCall();
  const labels = ask.chips.map((chip) => chip.label);
  const own = (text: string) => {
    setWriting(null);
    setSent([]);
    post("/api/kobble/explorations/say", { id, text, attached: [] }).catch(
      (error: unknown) => {
        setSent(null);
        setWriting(messageOf(error));
      },
    );
  };
  if (ask.answered && !changing)
    return (
      <Answered
        ask={ask}
        last={last}
        onChange={() => {
          setChanging(true);
        }}
      />
    );
  return (
    <div className="grid gap-2.5">
      {/* The question shows above its answers: they never stand alone. */}
      <Question ask={ask} />
      <Choices
        keys
        several={ask.several === true}
        lit={
          heard === null
            ? null
            : heardChoices(heard, labels, ask.several === true)
        }
        sent={sent}
        choices={ask.chips.map((chip) => ({
          label: chip.label,
          line: chip.line,
          icon: chip.icon ? <ChoiceIconOf icon={chip.icon} /> : undefined,
          recommended: chip.label === ask.recommended,
        }))}
        onAnswer={(picked) => {
          answer(picked, pickedWords(ask, picked), changing);
        }}
        onOwnWords={own}
      />
      {sent === null && (
        <AskHelps
          id={id}
          ask={ask}
          take={(label) => {
            answer([label], pickedWords(ask, [label]), changing);
          }}
        />
      )}
      {/* Doodle works on the answer from the tap on, before the chat says so. */}
      {sent !== null && !working && (
        <ChatStatus>{t("explore.doing.start")}</ChatStatus>
      )}
      {(problem ?? writing) && (
        <p role="alert" className="text-xs text-destructive">
          {problem ?? writing}
        </p>
      )}
    </div>
  );
}

function Question({ ask }: Readonly<{ ask: Answers }>) {
  return (
    <p className="max-w-[440px] text-[14.5px] leading-[1.4] font-semibold text-foreground">
      {ask.question}
    </p>
  );
}

// Answered: the question stays readable, what was picked is green with a
// tick, the others are gone.
function Answered({
  ask,
  last,
  onChange,
}: Readonly<{ ask: Answers; last: boolean; onChange: () => void }>) {
  const t = useTranslation().t;
  // Ways are taken off once one is picked: there is nothing to go back to.
  const changes = last && (ask.shows?.length ?? 0) <= 1;
  const picked =
    ask.answered && "picked" in ask.answered ? ask.answered.picked : [];
  return (
    <div className="grid max-w-[440px] gap-[7px]">
      <Question ask={ask} />
      {picked.map((label, at) => (
        <div
          key={label}
          className={cn(ANSWER, "border-[#b9e4da] bg-[#e3f5ee]")}
        >
          <span className={cn(NUMBER, "bg-success text-white")}>
            <Check aria-hidden className="size-3.5" />
          </span>
          <strong className="min-w-0 text-[13.5px] font-semibold break-words">
            {label}
          </strong>
          {changes && at === 0 && (
            <button
              type="button"
              className="ml-auto min-h-8 flex-none text-[13px] font-medium text-[#0b7a6d]"
              onClick={onChange}
            >
              {t("chat.ask.change")}
            </button>
          )}
        </div>
      ))}
      {picked.length === 0 && <FoldedLine />}
    </div>
  );
}

// What they'll get, when nothing open matters for the product: the lines in
// the product's words, Hand off (sent as their yes, so Doodle hands it off
// and says the card's number) and Change something, which puts the cursor
// in the chat's box.
function ReadyAsk({
  id,
  ask,
  onOwnWords,
}: Readonly<{
  id: string;
  ask: Extract<Ask, { kind: "ready" }>;
  onOwnWords: () => void;
}>) {
  const t = useTranslation().t;
  const heard = useHeardInCall();
  const { sent, problem, answer } = useAnswer(id, ask);
  const sending = sent !== null;
  return (
    <Confirmation>
      <ConfirmationTitle
        label={t("chat.ask.whatYouGet")}
        title={<ResultLines lines={ask.lines} />}
      />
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
            answer(["yes"], t("chat.ask.handItOff"));
          }}
        >
          <Check aria-hidden />
          {t("chat.ask.handOff")}
        </ConfirmationAction>
        <ConfirmationAction
          kind="quiet"
          disabled={sending}
          onClick={onOwnWords}
        >
          <Pencil aria-hidden />
          {t("chat.ask.changeSomething")}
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

function ResultLines({ lines }: Readonly<{ lines: string[] }>) {
  return (
    <ul className="grid list-disc gap-0.5 pl-4 font-medium">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

// Answered: a quiet "Answered" (what was picked is the person's message
// under it); a statement confirmed stays, quietly, so what was agreed is
// still read.
function Folded({ ask }: Readonly<{ ask: Ask }>) {
  if (!ask.answered) return null;
  return (
    <div className="grid gap-2">
      {ask.kind === "confirm" && (
        <p className="border-l-2 border-[#e5e7eb] py-px pl-2.5 text-[13px] text-[#374151]">
          {ask.statement}
        </p>
      )}
      {ask.kind === "result" && (
        <div className="border-l-2 border-[#e5e7eb] py-px pl-2.5 text-[13px] text-[#374151]">
          <ResultLines lines={ask.result} />
        </div>
      )}
      {ask.kind === "ready" && (
        <div className="border-l-2 border-[#e5e7eb] py-px pl-2.5 text-[13px] text-[#374151]">
          <ResultLines lines={ask.lines} />
        </div>
      )}
      <FoldedLine />
    </div>
  );
}

function FoldedLine() {
  const t = useTranslation().t;
  return (
    <p className="flex items-center gap-1.5 text-[12px] text-faint">
      <Check aria-hidden className="size-[13px] text-[#16a34a]" />
      {foldedWords(t)}
    </p>
  );
}

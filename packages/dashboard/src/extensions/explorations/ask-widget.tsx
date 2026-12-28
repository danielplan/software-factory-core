// Doodle's question box under its message (decisions 0029, 0044, 0110): the
// question, then two or three short answers to tap (Choices), or what they'll
// get (Confirmation, with Hand off and Change something, which puts the
// cursor in the chat's box). Their own words are written in the chat's box;
// "None of these" is sent as a message. A tap sends a normal message of the person's; the question then
// stays readable with what was picked, which the last question lets them
// change. A question only a sketch answers has no box here.

import { Check, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Confirmation,
  ConfirmationAction,
  ConfirmationActions,
  ConfirmationTitle,
} from "@/components/ai-elements/confirmation";
import { heardYes } from "@/lib/voice/heard-choice";

import { AnswersAsk } from "./answers-ask";
import type { Ask } from "./ask-words";
import { ExpertHead } from "./expert/expert-head";
import type { Looking } from "./expert/expert-looking";
import { FoldedLine } from "./folded-line";
import { useHeardInCall } from "./talk-call";
import { useAnswer } from "./use-answer";

export function AskWidget({
  id,
  ask,
  working = false,
  looking = null,
  last = false,
  onOwnWords,
}: Readonly<{
  id: string;
  ask: Ask;
  // Doodle already shows as working in the chat (its own line).
  working?: boolean;
  // What the Expert looks at now.
  looking?: Looking | null;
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
        looking={looking?.ask === ask.id ? looking : null}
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
      {ask.read && <ReadByExpert left={ask.read.left} />}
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

// That the Expert read the plan, and what of it is left to Bolt.
function ReadByExpert({ left }: Readonly<{ left: number }>) {
  const t = useTranslation().t;
  return (
    <p className="flex basis-full items-center gap-1.5 text-[12.5px] text-[#6d4ad8]">
      <ExpertHead size={20} className="flex-none" />
      {left === 0 ? t("expert.readAll") : t("expert.readLeft", { count: left })}
    </p>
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

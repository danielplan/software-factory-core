// What was said in the exploration's group chat (shadcn AI Elements' Chat
// and Message patterns), the newest in view: the
// kobold's words as plain text (with the steps it took, open while it
// builds), the person's in a soft bubble, the Expert's as its own member
// (expert-said.tsx); the kobold's reply while it writes, with what it is
// doing, and why it could not answer; the Expert's face while it looks.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import {
  Chat,
  ChatMine,
  ChatStatus,
  ChatTheirs,
  ChatTurn,
} from "@/components/ai-elements/chat";
import { Markdown } from "@/components/markdown";
import { stopWords } from "@/i18n/server-texts";
import { waitingFrom } from "@/lib/waiting-words";

import { isQuestion } from "../../../../core/src/kobble/ask.ts";

import { AskWidget } from "./ask-widget";
import { ExpertSaid } from "./expert/expert-said";
import { ExpertLooking, type Looking } from "./expert/expert-looking";
import { SentPictures } from "./chat-pictures";
import { DoodleName } from "./doodle-name";
import { MemoryLines } from "./memory-lines";
import { Said } from "./said";
import { endsWithStep, piecesOf, withoutQuestion } from "./said-pieces";
import { useDoing } from "./use-doing";
import { useNewestOwnTurn } from "./newest-own-turn";
import { WrapUp } from "./wrap-up";
import { namesDoodle } from "./who-spoke";
import { Sent, ShowMe } from "./chat-lines";

type Spoken = ExplorationPage["talk"]["messages"][number];

export function Messages({
  page,
  refused,
  onOwnWords,
  onTryAgain,
}: Readonly<{
  page: ExplorationPage;
  refused: string | null;
  // Puts the cursor in the chat's box, to answer in their own words.
  onOwnWords: () => void;
  onTryAgain: () => void;
}>) {
  const { talk } = page;
  const anchor = useNewestOwnTurn(talk.messages);
  // What waits to be taken in is shown under the answer being written.
  const waitingAt = waitingFrom(talk.messages);
  // Everything said, in the order it shows: the answer being written comes
  // before what waits to be taken in.
  const shown: { from: string }[] = [
    ...talk.messages.slice(0, waitingAt),
    ...(talk.writing === null ? [] : [{ from: "kobold" }]),
    ...talk.messages.slice(waitingAt),
    ...talk.after,
  ];
  // Asked under Doodle's question, it looks there (ask-widget.tsx).
  const looking: Looking | null =
    page.expert.looking?.kind === "question" ? null : page.expert.looking;
  const named = (message: { from: string }) =>
    namesDoodle(shown, shown.indexOf(message));
  // The Expert's quiet line after a point stays out: its box says it.
  const turn = (message: Spoken, at: number) =>
    message.changed ? null : (
      <ChatTurn key={at} id={String(at)} mine={at === anchor}>
        <Message
          message={message}
          named={named(message)}
          page={page}
          onOwnWords={onOwnWords}
        />
      </ChatTurn>
    );
  return (
    <Chat>
      {talk.messages
        .slice(0, waitingAt)
        .map((message, at) => turn(message, at))}
      {talk.writing !== null && (
        <ChatTurn id="writing">
          <Writing
            talk={talk}
            named={namesDoodle(shown, waitingAt)}
            looking={looking !== null}
          />
        </ChatTurn>
      )}
      {talk.messages
        .slice(waitingAt)
        .map((message, at) => turn(message, waitingAt + at))}
      {talk.after.map((message, at) =>
        message.changed ? null : (
          <ChatTurn key={`after-${String(at)}`} id={`after-${String(at)}`}>
            <Message
              message={message}
              named={named(message)}
              page={page}
              onOwnWords={onOwnWords}
            />
          </ChatTurn>
        ),
      )}
      {looking && lookingTurn(looking)}
      <ShowMe page={page} />
      {(talk.problem ?? refused) && (
        <ChatTurn id="problem">
          <Problem
            problem={talk.problem}
            refused={refused}
            onTryAgain={onTryAgain}
          />
        </ChatTurn>
      )}
      <Sent page={page} />
    </Chat>
  );
}

const lookingTurn = (looking: Looking) => (
  <ChatTurn id="expert-looking">
    <ExpertLooking looking={looking} />
  </ChatTurn>
);

// One message of the group chat: Doodle's words as plain text, with its
// quick question under them, the person's in a soft bubble, the Expert's as
// its own member. A message of the helper Doodle had before it built the
// prototypes itself (an old conversation) reads as plain words.
function Message({
  message,
  named,
  page,
  onOwnWords,
}: Readonly<{
  message: Spoken;
  // Doodle's name stands over it.
  named: boolean;
  page: ExplorationPage;
  onOwnWords: () => void;
}>) {
  if (message.from === "tinker")
    return message.text.trim() ? (
      <ChatTheirs>
        {named && <DoodleName />}
        <Markdown text={message.text} />
      </ChatTheirs>
    ) : null;
  if (message.from === "expert") return <ExpertSaid said={message} />;
  if (message.from === "kobold")
    return (
      <Doodle
        message={message}
        named={named}
        page={page}
        onOwnWords={onOwnWords}
      />
    );
  return (
    <ChatMine
      waiting={message.waiting}
      above={
        message.pictures && (
          <SentPictures
            exploration={page.exploration.id}
            pictures={message.pictures}
          />
        )
      }
    >
      {message.text.trim() ? <Markdown text={message.text} /> : null}
    </ChatMine>
  );
}

// Doodle's words, with the quick question and what it remembered under them.
function besideItsBox({
  text,
  ask,
}: Readonly<ExplorationPage["talk"]["messages"][number]>): string {
  if (ask?.kind === "answers") return withoutQuestion(text, ask.question);
  if (ask?.kind === "ready") return withoutQuestion(text, ask.lines.join("\n"));
  return text;
}

function Doodle({
  message,
  named,
  page,
  onOwnWords,
}: Readonly<{
  message: Spoken;
  named: boolean;
  page: ExplorationPage;
  onOwnWords: () => void;
}>) {
  const text = besideItsBox(message);
  // Over the Expert's box, Doodle's name stands only when Doodle says
  // something of its own first.
  const experts = message.ask?.kind === "answers" && message.ask.expert;
  return (
    <ChatTheirs>
      {named && !(experts && piecesOf(text).length === 0) && <DoodleName />}
      <Said text={text} />
      {message.ask && (
        <AskWidget
          id={page.exploration.id}
          ask={message.ask}
          working={page.talk.writing !== null}
          looking={page.expert.looking}
          last={message.ask.id === lastQuestion(page)}
          onOwnWords={onOwnWords}
        />
      )}
      {message.wrap && <WrapUp page={page} wrap={message.wrap} />}
      {message.memory && (
        <MemoryLines exploration={page.exploration.id} notes={message.memory} />
      )}
    </ChatTheirs>
  );
}

// Why the kobold could not answer, in the language shown, or why what the
// person did was refused.
function Problem({
  problem,
  refused,
  onTryAgain,
}: Readonly<{
  problem: string | null;
  refused: string | null;
  onTryAgain: () => void;
}>) {
  const t = useTranslation().t;
  if (!problem)
    return (
      <p role="alert" className="text-xs text-destructive">
        {refused}
      </p>
    );
  // The way out: how to fix it, and Try again, as a button.
  const again = t("explore.talk.tryAgain");
  const words = stopWords(problem, t);
  const how = words.how === again ? "" : words.how;
  return (
    <p role="alert" className="text-xs text-destructive">
      {[words.reason, how].filter(Boolean).join(". ")}.{" "}
      <button
        type="button"
        className="font-medium underline underline-offset-2 hover:no-underline"
        onClick={onTryAgain}
      >
        {again}
      </button>
    </p>
  );
}

// The kobold's answer while it writes, or what it is doing before it does.
function Writing({
  talk,
  named,
  looking,
}: Readonly<{
  talk: ExplorationPage["talk"];
  named: boolean;
  // The Expert looks meanwhile: its line says what happens.
  looking: boolean;
}>) {
  const doing = useDoing(talk);
  const line = looking ? null : <ChatStatus>{doing.line}</ChatStatus>;
  // Nothing to show yet (only the question box's step, which is not drawn).
  if (!talk.writing || piecesOf(talk.writing).length === 0)
    return looking ? null : (
      <div className="grid gap-2">
        {named && <DoodleName />}
        {line}
      </div>
    );
  // Its words so far, with the steps it took; after a step, what it does now.
  return (
    <div className="grid max-w-[94%] gap-2 self-start">
      {named && <DoodleName />}
      <div className="text-muted-foreground">
        <Said text={talk.writing} live />
      </div>
      {endsWithStep(talk.writing) && line}
    </div>
  );
}

// The last question asked in the chat.
function lastQuestion(page: ExplorationPage) {
  return page.talk.messages.findLast((one) => one.ask && isQuestion(one.ask))
    ?.ask?.id;
}

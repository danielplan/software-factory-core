// What was said in the exploration's group chat (shadcn AI Elements' Chat
// and Message patterns), the newest in view: the
// kobold's words as plain text (with the steps it took, open while it
// builds), the person's in a soft bubble, the Expert's as its own member
// (expert-said.tsx); the kobold's reply while it writes, with what it is
// doing, and why it could not answer; "Expert is thinking…" while the
// Expert looks.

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
import { ExpertThinking } from "./expert/expert-thinking";
import { ProposedRules } from "./expert/house-rules";
import { SentPictures } from "./chat-pictures";
import { Said } from "./said";
import { endsWithStep, piecesOf, withoutQuestion } from "./said-pieces";
import { useDoing } from "./use-doing";
import { useNewestOwnTurn } from "./newest-own-turn";
import { WrapUp } from "./wrap-up";
import { SentLine, ShowMe } from "./chat-lines";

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
  const turn = (message: Spoken, at: number) => (
    <ChatTurn key={at} id={String(at)} mine={at === anchor}>
      <Message message={message} page={page} onOwnWords={onOwnWords} />
    </ChatTurn>
  );
  return (
    <Chat>
      {talk.messages
        .slice(0, waitingAt)
        .map((message, at) => turn(message, at))}
      {talk.writing !== null && (
        <ChatTurn id="writing">
          <Writing talk={talk} />
        </ChatTurn>
      )}
      {talk.messages
        .slice(waitingAt)
        .map((message, at) => turn(message, waitingAt + at))}
      {talk.after.map((message, at) => (
        <ChatTurn key={`after-${String(at)}`} id={`after-${String(at)}`}>
          <Message message={message} page={page} onOwnWords={onOwnWords} />
        </ChatTurn>
      ))}
      {page.expert.thinking && (
        <ChatTurn id="expert-thinking">
          <ExpertThinking />
        </ChatTurn>
      )}
      <ShowMe page={page} />
      <SentLine page={page} />
      <ProposedRules rules={page.rules} />
      {(talk.problem ?? refused) && (
        <ChatTurn id="problem">
          <Problem
            problem={talk.problem}
            refused={refused}
            onTryAgain={onTryAgain}
          />
        </ChatTurn>
      )}
    </Chat>
  );
}

// One message of the group chat: Doodle's words as plain text, with its
// quick question under them, the person's in a soft bubble, the Expert's as
// its own member. A message of the helper Doodle had before it built the
// prototypes itself (an old conversation) reads as plain words.
function Message({
  message,
  page,
  onOwnWords,
}: Readonly<{
  message: Spoken;
  page: ExplorationPage;
  onOwnWords: () => void;
}>) {
  if (message.from === "tinker")
    return message.text.trim() ? (
      <ChatTheirs>
        <Markdown text={message.text} />
      </ChatTheirs>
    ) : null;
  if (message.from === "expert")
    return <ExpertSaid page={page} said={message} />;
  if (message.from === "kobold")
    return (
      <ChatTheirs>
        <Said
          text={
            message.ask?.kind === "answers"
              ? withoutQuestion(message.text, message.ask.question)
              : message.text
          }
        />
        {message.ask && (
          <AskWidget
            id={page.exploration.id}
            ask={message.ask}
            working={page.talk.writing !== null}
            last={message.ask.id === lastQuestion(page)}
            onOwnWords={onOwnWords}
          />
        )}
        {message.wrap && <WrapUp page={page} wrap={message.wrap} />}
      </ChatTheirs>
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
function Writing({ talk }: Readonly<{ talk: ExplorationPage["talk"] }>) {
  const doing = useDoing(talk);
  const line = <ChatStatus>{doing.line}</ChatStatus>;
  // Nothing to show yet (only the question box's step, which is not drawn).
  if (!talk.writing || piecesOf(talk.writing).length === 0) return line;
  // Its words so far, with the steps it took; after a step, what it does now.
  return (
    <div className="grid max-w-[94%] gap-2 self-start">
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

// What was said in the exploration's group chat (shadcn AI Elements' Chat
// and Message patterns), the newest in view: the
// kobold's words as plain text, the person's in a soft bubble, Tinker's and
// the Expert's as their own members (tinker-said.tsx, expert-said.tsx); the
// kobold's reply while it writes, with what it is doing, and why it could
// not answer; "Expert is thinking…" while the Expert looks. What Tinker
// said while the kobold answers comes after the reply.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Chat, ChatTurn } from "@/components/ai-elements/chat";
import { Markdown } from "@/components/markdown";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message as Turn, MessageContent } from "@/components/ui/message";
import { stopWords } from "@/i18n/server-texts";

import { AskWidget } from "./ask-widget";
import { ExpertSaid } from "./expert/expert-said";
import { ExpertThinking } from "./expert/expert-thinking";
import { ProposedRules } from "./expert/house-rules";
import { SentPictures } from "./chat-pictures";
import { endsWithStep, Said } from "./said";
import { TinkerSaid } from "./tinker-said";
import { useDoing } from "./use-doing";
import { useNewestOwnTurn } from "./newest-own-turn";
import { WrapUp } from "./wrap-up";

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
  return (
    <Chat className="px-4 py-4 text-[12.5px] leading-relaxed">
      {talk.messages.map((message, at) => (
        <ChatTurn key={at} id={String(at)} mine={at === anchor}>
          <Message message={message} page={page} onOwnWords={onOwnWords} />
        </ChatTurn>
      ))}
      {talk.writing !== null && (
        <ChatTurn id="writing">
          <Writing talk={talk} />
        </ChatTurn>
      )}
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
// quick question under them, the person's in a soft bubble, Tinker's and
// the Expert's as their own members.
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
    return <TinkerSaid said={message} page={page} />;
  if (message.from === "expert")
    return <ExpertSaid page={page} said={message} />;
  if (message.from === "kobold")
    return (
      <Turn className="max-w-[94%] text-[12.5px]">
        <MessageContent className="gap-2">
          <Said text={message.text} />
          {message.ask && (
            <AskWidget
              id={page.exploration.id}
              ask={message.ask}
              onOwnWords={onOwnWords}
            />
          )}
          {message.wrap && <WrapUp page={page} wrap={message.wrap} />}
        </MessageContent>
      </Turn>
    );
  return (
    <Turn align="end" className="text-[12.5px]">
      <MessageContent className="gap-1.5">
        {message.pictures && (
          <SentPictures
            exploration={page.exploration.id}
            pictures={message.pictures}
          />
        )}
        {message.text.trim() && (
          <Bubble align="end" variant="muted" className="max-w-[85%]">
            <BubbleContent className="rounded-xl rounded-br-md bg-wash px-3 py-1.5 text-[12.5px] text-foreground">
              <Markdown text={message.text} />
            </BubbleContent>
          </Bubble>
        )}
      </MessageContent>
    </Turn>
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
  const line = (
    <p className="flex items-center gap-2 self-start text-[12.5px] [overflow-wrap:anywhere] text-muted-foreground">
      <span className="size-1.5 flex-none rounded-full bg-blue motion-safe:animate-breathe" />
      {doing.line}
    </p>
  );
  if (!talk.writing) return line;
  // Its words so far, with the steps it took; after a step, what it does now.
  return (
    <div className="grid max-w-[94%] gap-2 self-start">
      <div className="text-muted-foreground">
        <Said text={talk.writing} />
      </div>
      {endsWithStep(talk.writing) && line}
    </div>
  );
}

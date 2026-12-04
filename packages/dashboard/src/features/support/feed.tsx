// The conversation (shadcn AI Elements' Chat and Message patterns):
// Sprocket's lines type in after a moment of thinking, the person's own
// lines, and the quick replies under the last one.

import type { TFunction } from "i18next";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Chat, ChatTurn } from "@/components/ai-elements/chat";
import { Markdown } from "@/components/markdown";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent } from "@/components/ui/message";

import { Thinking } from "./chips";
import { useOnBoard } from "@/api/feedback-board";
import { QuickReplies } from "./quick-replies";
import { SimilarOffer, SimilarRow } from "./similar-posts";
import type { Line, Thread } from "./tell-kobold";

// The kobold's lines already typed in, so they do not type again.
const typed = new Set<number>();

type KoboldSaid = Extract<Line, { from: "kobold" }>;

type Words = TFunction;

// The lines that say the same every time.
const PLAIN = ["askError", "draft", "added", "cleaned"] as const;
const isPlain = (say: string): say is (typeof PLAIN)[number] =>
  PLAIN.some((one) => one === say);

// The lines that depend on the thread or on a number.
function saidWith(
  line: KoboldSaid,
  thread: Thread,
  thumbs: number,
  t: Words,
): string | null {
  const n = line.number ?? 0;
  switch (line.say) {
    case "askBug":
      // "Sorry" was said already, when the person chose "Something is
      // wrong".
      return thread.lines.some(
        (one) => one.from === "kobold" && one.say === "startBug",
      )
        ? t("feedback.window.askBugAfterSorry")
        : t("feedback.chat.askBug");
    case "similar":
      return t("feedback.window.similar", {
        teams: thumbs,
        context: thread.kind === "bug" ? "bug" : undefined,
      });
    case "thumbed":
      return t("feedback.window.thumbed", { n });
    case "posted":
      return t("feedback.window.posted", { n });
    case "moved":
      return t(`feedback.chat.moved.${line.state ?? "sent"}`, { n });
    default:
      return null;
  }
}

// The words of a kobold line.
function wordsOf(
  line: KoboldSaid,
  thread: Thread,
  thumbs: number,
  t: Words,
): string {
  if (isPlain(line.say)) return t(`feedback.window.lines.${line.say}`);
  const said = saidWith(line, thread, thumbs, t);
  if (said) return said;
  switch (line.say) {
    case "startBug":
    case "startWish":
    case "startAsk":
      return t(`feedback.window.starts.${line.say}.line`);
    case "invite":
    case "askWish":
    case "askAgain":
      return t(`feedback.chat.${line.say}`);
    default:
      return "";
  }
}

// How much of the text is typed so far; it types in, two letters at a time.
function useTyping(line: KoboldSaid, text: string, onDone: () => void): number {
  const [shown, setShown] = useState(() =>
    typed.has(line.id) ? text.length : 0,
  );
  useEffect(() => {
    if (shown >= text.length) {
      if (!typed.has(line.id)) {
        typed.add(line.id);
        onDone();
      }
      return;
    }
    const timer = setTimeout(() => {
      setShown((was) => Math.min(text.length, was + 2));
    }, 14);
    return () => {
      clearTimeout(timer);
    };
  }, [shown, text, line.id, onDone]);
  return shown;
}

function KoboldLine({
  line,
  thread,
  onDone,
}: Readonly<{
  line: KoboldSaid;
  thread: Thread;
  onDone: () => void;
}>) {
  const t = useTranslation().t;
  const n = line.number ?? 0;
  const onBoard = useOnBoard().find((one) => one.number === n);
  const text = wordsOf(line, thread, onBoard?.thumbs ?? 0, t);
  const shown = useTyping(line, text, onDone);
  const offer = line.say === "similar" && onBoard && shown >= text.length;
  return (
    <Message className="text-[13px]">
      <MessageContent className="gap-2.5">
        <div className="max-w-[92%] self-start">
          <Markdown text={text.slice(0, shown)} />
        </div>
        {offer && thread.step === "similar" && (
          <SimilarOffer post={onBoard} problem={thread.problem} />
        )}
        {offer && thread.step !== "similar" && (
          <SimilarRow post={onBoard} thumbed={thread.follows === n} />
        )}
      </MessageContent>
    </Message>
  );
}

export function Feed({ thread }: Readonly<{ thread: Thread }>) {
  const [, setDone] = useState(0);
  const last = thread.lines.at(-1);
  const lastTyped = last?.from === "kobold" && typed.has(last.id);
  return (
    <Chat className="gap-2.5 px-4 pt-3 pb-2 text-[13px] leading-relaxed">
      <div className="flex-1" />
      {thread.lines.map((line) => (
        <ChatTurn key={line.id} id={String(line.id)} mine={line.from === "you"}>
          {line.from === "you" ? (
            <Message
              align="end"
              className="text-[13px] motion-safe:animate-rise"
            >
              <MessageContent>
                <Bubble align="end" variant="muted" className="max-w-[85%]">
                  <BubbleContent className="rounded-2xl rounded-br-md bg-surface px-3 py-1.5 text-[13px]">
                    {line.text}
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ) : (
            <KoboldLine
              line={line}
              thread={thread}
              onDone={() => {
                setDone((n) => n + 1);
              }}
            />
          )}
        </ChatTurn>
      ))}
      {thread.thinking && (
        <ChatTurn id="thinking">
          <Thinking />
        </ChatTurn>
      )}
      {!thread.thinking && lastTyped && (
        <ChatTurn id="replies">
          <QuickReplies thread={thread} say={last.say} />
        </ChatTurn>
      )}
    </Chat>
  );
}

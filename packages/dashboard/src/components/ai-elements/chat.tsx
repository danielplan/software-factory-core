// The thread of a chat with a kobold, after shadcn's AI Elements Chat
// pattern: the turns inside a Message Scroller, which follows the answer
// while it is written as long as the person stays at the newest words, and
// a button back to them when they scrolled up to read. Every chat with a
// kobold (Sprocket's window, the setup coach, an exploration's group chat)
// is built from these pieces, so they all look the same: the person's words
// in a soft bubble, a kobold's as plain text, and one line while it works.

import { ArrowDown } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent } from "@/components/ui/message";
import { cn } from "@/lib/utils";

export function Chat({
  children,
  className,
}: Readonly<{ children: ReactNode; className?: string }>) {
  const t = useTranslation().t;
  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent
            className={cn(
              "gap-3 px-4 py-3 text-[13px] leading-relaxed",
              className,
            )}
          >
            {children}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton
          variant="outline"
          size="icon-sm"
          // Centred under the thread (the scroller's own start-inset class
          // is not one Tailwind makes here, so it sat half off the left).
          className="left-1/2 size-8 rounded-full border-[#e5e7eb] bg-white text-[#374151] shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:bg-[#f4f4f6] [&_svg]:size-4 [&_svg]:stroke-[1.8]"
        >
          <ArrowDown />
          <span className="sr-only">{t("chat.toEnd")}</span>
        </MessageScrollerButton>
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

// One turn of the thread; the person's own turns anchor the scroll, so
// what they said settles near the top and the answer comes in under it.
export function ChatTurn({
  id,
  mine = false,
  children,
}: Readonly<{ id: string; mine?: boolean; children: ReactNode }>) {
  return (
    <MessageScrollerItem messageId={id} scrollAnchor={mine}>
      {children}
    </MessageScrollerItem>
  );
}

// The person's own words: a soft bubble at the right.
export function ChatMine({
  above,
  waiting = false,
  children,
}: Readonly<{
  // What goes above the bubble (pictures sent with the words).
  above?: ReactNode;
  // Said while the kobold worked and not taken in yet: a quiet mark under
  // the bubble says so.
  waiting?: boolean;
  children?: ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <Message align="end" className="text-[13px] motion-safe:animate-rise">
      <MessageContent className="gap-1.5">
        {above}
        {children != null && (
          <Bubble align="end" variant="muted" className="max-w-[85%]">
            <BubbleContent className="rounded-xl rounded-br-md bg-wash px-3 py-1.5 text-[13px] text-foreground">
              {children}
            </BubbleContent>
          </Bubble>
        )}
        {waiting && (
          <span className="self-end text-xs text-muted-foreground">
            {t("chat.waiting")}
          </span>
        )}
      </MessageContent>
    </Message>
  );
}

// A kobold's words: plain text at the left, with what goes under them
// (cards, quick replies, a question to tap).
export function ChatTheirs({
  className,
  children,
}: Readonly<{ className?: string; children: ReactNode }>) {
  return (
    <Message className={cn("max-w-[94%] text-[13px]", className)}>
      <MessageContent className="gap-2">{children}</MessageContent>
    </Message>
  );
}

// What a kobold does before (or between) its words: a breathing dot and
// a line.
export function ChatStatus({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <p className="flex items-center gap-2 self-start text-[13px] [overflow-wrap:anywhere] text-muted-foreground motion-safe:animate-rise">
      <span className="size-1.5 flex-none rounded-full bg-blue motion-safe:animate-breathe" />
      {children}
    </p>
  );
}

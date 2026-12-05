// The thread of a chat with a kobold, after shadcn's AI Elements Chat
// pattern: the turns inside a Message Scroller, which follows the answer
// while it is written as long as the person stays at the newest words, and
// a button back to them when they scrolled up to read.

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
          <MessageScrollerContent className={cn("gap-4", className)}>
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

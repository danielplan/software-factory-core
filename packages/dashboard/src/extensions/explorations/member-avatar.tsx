// A member's face beside its message in the group chat (Doodle's
// build messages, the Expert): shadcn's MessageAvatar, at the top of the message.

import type { ReactNode } from "react";

import { MessageAvatar } from "@/components/ui/message";

export function MemberAvatar({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <MessageAvatar className="mt-0.5 min-w-0 self-start bg-transparent">
      {children}
    </MessageAvatar>
  );
}

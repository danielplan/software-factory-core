// The panel beside the board: who the kobold is, and the chat
// (talk-panel.tsx). The plan opens from the top bar (plan-dialog.tsx).

import { useState } from "react";

import type { ExplorationPage } from "@/api/client";

import { Who } from "./explorer-header";
import { ChatTab } from "./talk-panel";

export function TalkPanel({
  page,
  attached,
  about,
  onDropAbout,
  onSent,
  onDetach,
}: Readonly<{
  page: ExplorationPage;
  attached: string[];
  about?: string | null;
  onDropAbout?: () => void;
  onSent: () => void;
  onDetach: (thing: string) => void;
}>) {
  const [refused, setRefused] = useState<string | null>(null);
  const open = page.exploration.status === "exploring";
  return (
    // Narrow, the panel sits below the board and leaves it room: a question
    // answered on the board is seen there too.
    <aside className="flex min-h-0 w-[23rem] flex-none flex-col border-l border-border bg-card max-lg:h-[55%] max-lg:w-full max-lg:border-t max-lg:border-l-0">
      <Who page={page} />
      <ChatTab
        page={page}
        refused={refused}
        open={open}
        attached={attached}
        about={about}
        onDropAbout={onDropAbout}
        onSent={onSent}
        onDetach={onDetach}
        onRefused={setRefused}
      />
    </aside>
  );
}

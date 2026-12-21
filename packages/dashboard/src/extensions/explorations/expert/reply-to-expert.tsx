// Replying to the Expert: a small button under what it said. Pressing it
// switches the box to talking to the Expert (what is typed goes to it) and
// puts the cursor there, so the team answers in the chat as in any other
// conversation. The chat provides what the button does (talk-panel.tsx).

import { Reply } from "lucide-react";
import { createContext, useContext } from "react";
import { useTranslation } from "react-i18next";

export const ReplyToExpert = createContext<(() => void) | null>(null);

export function ReplyButton() {
  const t = useTranslation().t;
  const reply = useContext(ReplyToExpert);
  if (!reply) return null;
  return (
    <button
      type="button"
      onClick={reply}
      className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium text-muted-foreground hover:bg-wash hover:text-foreground"
    >
      <Reply aria-hidden className="size-3" />
      {t("expert.reply")}
    </button>
  );
}

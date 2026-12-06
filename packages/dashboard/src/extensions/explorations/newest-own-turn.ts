// Which of the person's turns pins the chat's scroll: only their newest,
// and only one they sent while the chat was open. Every own turn used to
// pin it, and the scroller jumps back to any pinned turn it has not handled
// yet; the turns already there when the page opened were never handled, so
// opening the Expert's card (or any other change) threw the chat back up to
// an old message.

import { useState } from "react";

export function useNewestOwnTurn(
  messages: readonly { from: string }[],
): number {
  const [atOpen] = useState(messages.length);
  const newest = messages.findLastIndex((message) => message.from === "you");
  return newest >= atOpen ? newest : -1;
}

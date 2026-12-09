// Which of the person's turns pins the chat's scroll: only their newest,
// and only one they sent while the chat was open. Every own turn used to
// pin it, and the scroller jumps back to any pinned turn it has not handled
// yet; the turns already there when the page opened were never handled, so
// opening the Expert's card (or any other change) threw the chat back up to
// an old message. A question to the Expert sent from its buttons
// ("@Expert …") does not pin it either: the chat stays at its end, where
// the Expert's looking shows, with no empty room under the question.

import { useEffect, useRef, useState } from "react";

export function useNewestOwnTurn(
  messages: readonly { from: string; text?: string }[],
): number {
  const [atOpen] = useState(messages.length);
  const newest = messages.findLastIndex((message) => message.from === "you");
  if (newest >= 0 && messages[newest]?.text?.startsWith("@Expert")) return -1;
  return newest >= atOpen ? newest : -1;
}

// Calls back each time the person says something new, however it was said
// (typed, a tapped answer, a voice turn): what they attached for their next
// message is then said and comes off the box. A tapped answer used to leave
// it attached to every turn after.
export function useOnOwnTurn(
  messages: readonly { from: string }[],
  clear: (none: string[]) => void,
): void {
  const own = messages.filter((message) => message.from === "you").length;
  const seen = useRef(own);
  useEffect(() => {
    if (own > seen.current) clear([]);
    seen.current = own;
  }, [own, clear]);
}

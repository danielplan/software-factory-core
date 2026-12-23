// What a signal's buttons do: Hand off / Explore / Dismiss, and answering
// one of Sieve's proposals with Yes or No.
// Explore opens the exploration right away in Sprocket's window, as a chat:
// the window starts it, so Doodle begins from the signals; the signal slides
// away at the click, and comes back when it did not go. Hand off and Dismiss
// take a while (a card is made, issues are closed): the signal stays, working,
// until the server says it is done.

import { useState } from "react";

import { messageOf, post } from "@/api/client";
import { joinExploration } from "@/lib/join-exploration";
import type { SortDone, SortGroup, SortingView } from "@/api/schemas/signals";

export type Doing = SortingView["working"][number]["did"];

export type ThingActing = ReturnType<typeof useThingAct>;

const doingOf = (route: string): Doing | null =>
  route === "handoff" || route === "dismiss" ? route : null;

export function useThingAct(
  group: SortGroup,
  // What the server says it is doing with it now, if anything.
  working: Doing | null,
  onSaid: (said: string) => void,
) {
  const [pressed, setPressed] = useState<Doing | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const doing = working ?? pressed;
  const act = (route: string, body: Record<string, unknown> = {}) => {
    setBusy(true);
    setPressed(doingOf(route));
    setLeaving(route === "explore");
    post<{ done?: SortDone }>(`/api/kobble/signals/group/${route}`, {
      group: group.id,
      ...body,
    }).then(
      (said) => {
        // Handed off or dismissed, it stays so until the list is read again.
        if (!doingOf(route)) setBusy(false);
        const to = said.done?.did === "exploration" ? said.done.id : null;
        if (to) joinExploration(to);
      },
      (error: unknown) => {
        setBusy(false);
        setPressed(null);
        setLeaving(false);
        onSaid(messageOf(error));
      },
    );
  };
  const answer = (proposal: string, yes: boolean) => {
    act("proposal", { proposal, yes });
  };
  return { busy: busy || doing !== null, doing, leaving, act, answer };
}

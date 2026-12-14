// What a thing's buttons do: Hand off / Explore / Dismiss, moving it to
// the other kind, and answering one of Sieve's proposals with Yes or No.
// Explore opens the exploration right away: its page starts an exploring
// one, so Doodle begins from the signals.

import { useState } from "react";
import { useNavigate } from "react-router";

import { messageOf, post } from "@/api/client";
import type { SortDone, SortGroup } from "@/api/schemas/signals";

import type { MenuAct } from "./sieve-menu";

export function useThingAct(group: SortGroup, onSaid: (said: string) => void) {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const act = (route: string, body: Record<string, unknown> = {}) => {
    setBusy(true);
    post<{ done?: SortDone }>(`/api/kobble/signals/group/${route}`, {
      group: group.id,
      ...body,
    }).then(
      (said) => {
        setBusy(false);
        const to = said.done?.did === "exploration" ? said.done.id : null;
        if (to) void navigate(`/explore/${encodeURIComponent(to)}`);
      },
      (error: unknown) => {
        setBusy(false);
        onSaid(messageOf(error));
      },
    );
  };
  const pick = (what: MenuAct) => {
    if (what === "dismiss") act("dismiss");
    else act("move", { kind: what });
  };
  const answer = (proposal: string, yes: boolean) => {
    act("proposal", { proposal, yes });
  };
  return { busy, act, pick, answer };
}

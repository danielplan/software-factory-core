// What a thing's buttons do: Hand off / Explore / Dismiss, moving it to
// the other kind, and answering one of Sieve's proposals with Yes or No.
// Explore opens the exploration right away: its page starts an exploring
// one, so Doodle begins from the signals. A thing that goes (handed off,
// explored, dismissed) starts to slide away at the click, and comes back
// when it did not go.

import { useState } from "react";
import { useNavigate } from "react-router";

import { messageOf, post } from "@/api/client";
import type { SortDone, SortGroup } from "@/api/schemas/signals";

import type { MenuAct } from "./sieve-menu";

const GOES = new Set(["handoff", "explore", "dismiss"]);

export type ThingActing = ReturnType<typeof useThingAct>;

export function useThingAct(group: SortGroup, onSaid: (said: string) => void) {
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const navigate = useNavigate();
  const act = (route: string, body: Record<string, unknown> = {}) => {
    setBusy(true);
    setLeaving(GOES.has(route));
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
        setLeaving(false);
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
  return { busy, leaving, act, pick, answer };
}

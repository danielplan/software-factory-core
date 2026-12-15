// Hand off all, as a button's state: the ready things go one after the
// other (hand-off-ready.ts); a thing that fails says why, and the rest stay.

import { useState } from "react";

import { messageOf, post } from "@/api/client";

import { handOffAll } from "./hand-off-ready";

export function useHandOffAll(
  ids: readonly string[],
  onSaid: (said: string) => void,
) {
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true);
    handOffAll(ids, (id) =>
      post("/api/kobble/signals/group/handoff", { group: id }),
    ).then(
      () => {
        setBusy(false);
      },
      (error: unknown) => {
        setBusy(false);
        onSaid(messageOf(error));
      },
    );
  };
  return { busy, go };
}

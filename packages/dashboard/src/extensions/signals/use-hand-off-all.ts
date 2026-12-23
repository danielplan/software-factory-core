// Hand off all, as a button's state: the ready things go in one run, which
// the server works through; a thing that fails says why, and the rest stay.

import { useState } from "react";

import { messageOf, post } from "@/api/client";

export function useHandOffAll(
  ids: readonly string[],
  onSaid: (said: string) => void,
) {
  // The ids pressed, until the answer: the server says so itself once the
  // page has read it again.
  const [going, setGoing] = useState<readonly string[]>([]);
  const go = () => {
    setGoing(ids);
    post("/api/kobble/signals/group/handoff-all", { groups: ids }).then(
      () => {
        setGoing([]);
      },
      (error: unknown) => {
        setGoing([]);
        onSaid(messageOf(error));
      },
    );
  };
  return { busy: going.length > 0, going, go };
}

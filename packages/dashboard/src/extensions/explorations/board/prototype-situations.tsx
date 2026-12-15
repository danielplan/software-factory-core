// The situations the prototype can show, on its frame: other made-up data
// (an ordinary day, a first visit, a busy week), one click each. Only the
// ones the page handles (situation-view.ts: it reads the world, or names the
// situation as a `?state=`); none to choose from, no switch. The picked one
// starts the exploration's made-up data again from it (every prototype open
// shows it within seconds), or starts the prototype again with its data made
// for it, and the page opens at `?state=` when it names it. `current` is the
// one this prototype shows.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { Segment, SwitchRow } from "./prototype-switches";
import { offered } from "./situation-view";

export function Situations({
  situations,
  states,
  current,
  onPick,
}: Readonly<{
  situations: ExplorationPage["situations"];
  // The states the prototype's page names (`?state=`).
  states: readonly string[];
  current: string | null;
  onPick: (situation: string) => void;
}>) {
  const t = useTranslation().t;
  const names = offered(situations, states);
  if (names.length < 2) return null;
  return (
    <SwitchRow label={t("explore.board.situation")} role="group">
      {names.map((one) => (
        <Segment
          key={one.key}
          on={current === one.key}
          title={one.about}
          onPick={() => {
            onPick(one.key);
          }}
        >
          {one.name}
        </Segment>
      ))}
    </SwitchRow>
  );
}

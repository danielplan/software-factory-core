// The situations the prototype can show, on its frame: other made-up data
// (an ordinary day, a first visit, a busy week), one click each. Only for a
// product that changes with them (a `world` folder, or situations its
// factory names for its prototype); none, no switch. The picked one starts
// the exploration's made-up data again from it (every prototype open shows
// it within seconds), or starts the prototype again with its data made for
// it. `current` is the one this prototype shows.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { Segment, SwitchRow } from "./prototype-switches";
import { switchShown } from "./situation-view";

export function Situations({
  situations,
  current,
  onPick,
}: Readonly<{
  situations: ExplorationPage["situations"];
  current: string | null;
  onPick: (situation: string) => void;
}>) {
  const t = useTranslation().t;
  if (!switchShown(situations)) return null;
  return (
    <SwitchRow label={t("explore.board.situation")} role="group">
      {situations.names.map((one) => (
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

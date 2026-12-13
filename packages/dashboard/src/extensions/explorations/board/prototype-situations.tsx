// The situations the prototype can show, on its frame: other made-up data
// (an ordinary day, a first visit, a busy week), one click each. The product
// names them; the picked one starts the exploration's made-up data again from
// it, and every prototype open shows it within seconds.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { Segment, SwitchRow } from "./prototype-switches";

export function Situations({
  situations,
  onPick,
}: Readonly<{
  situations: ExplorationPage["situations"];
  onPick: (situation: string) => void;
}>) {
  const t = useTranslation().t;
  // One situation is no choice.
  if (situations.names.length < 2) return null;
  return (
    <SwitchRow label={t("explore.board.situation")} role="group">
      {situations.names.map((one) => (
        <Segment
          key={one.key}
          on={situations.current === one.key}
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

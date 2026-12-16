// The prototype's states, on its frame: one row, "State", one click each
// (state-row.ts). A moment of the feature opens its address in the running
// prototype, at once: nothing starts again. A set of made-up data, only when
// the maker named it for this feature, starts the exploration's data again
// from it (every prototype open shows it within seconds), or starts a
// prototype with its own demo again with its data made for it. No states, no
// row.

import { useTranslation } from "react-i18next";

import { Segment, SwitchRow } from "./prototype-switches";
import type { Entry } from "./state-row";

export function StateRow({
  entries,
  shown,
  onPick,
}: Readonly<{
  entries: readonly Entry[];
  shown: string;
  onPick: (entry: Entry) => void;
}>) {
  const t = useTranslation().t;
  if (entries.length === 0) return null;
  return (
    <SwitchRow label={t("explore.board.situation")} role="group">
      {entries.map((entry) => (
        <Segment
          key={entry.key}
          on={shown === entry.key}
          title={entry.kind === "data" ? entry.about : undefined}
          onPick={() => {
            onPick(entry);
          }}
        >
          {entry.name}
        </Segment>
      ))}
    </SwitchRow>
  );
}

// The screens the plan names that no state shows, and why (said by the maker
// on the prototype, so nobody wonders whether they were forgotten).
export function LeftOut({
  screens,
}: Readonly<{ screens: readonly { screen: string; why: string }[] }>) {
  const t = useTranslation().t;
  if (screens.length === 0) return null;
  return (
    <ul className="nodrag m-0 list-none space-y-0.5 p-0 text-[11px] text-muted-foreground">
      {screens.map(({ screen, why }) => (
        <li key={screen} className="break-words">
          {t("explore.board.leftOut", { screen, why })}
        </li>
      ))}
    </ul>
  );
}

// "Hand off N bugs": one grey button in the title line that hands off every
// bug on the page, one after the other. Shown when there are two or more.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { Icon, PillButton } from "./sieve-bits";
import type { useHandOffAll } from "./use-hand-off-all";

export function HandOffAll({
  bugs,
  all,
}: Readonly<{
  bugs: readonly SortGroup[];
  all: ReturnType<typeof useHandOffAll>;
}>) {
  const t = useTranslation().t;
  if (bugs.length < 2) return null;
  return (
    <PillButton tone="grey" busy={all.busy} onClick={all.go}>
      <Icon name="handoff" />
      {t("signals.sieve.handOffBugs", { count: bugs.length })}
    </PillButton>
  );
}

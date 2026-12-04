// A hand-off that stopped part-way: its cards are remembered on the
// exploration, which is not handed off yet. The page says so, and handing
// off again finishes it.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

function unfinishedHandOff(
  exploration: ExplorationPage["exploration"],
): boolean {
  const open = !["handed-off", "dropped"].includes(exploration.status);
  return open && (exploration.partCards?.length ?? 0) > 0;
}

// The hand-off button's words: Hand off again while one is unfinished.
export function useHandOffWords(
  exploration: ExplorationPage["exploration"],
  key: string,
): string {
  const t = useTranslation().t;
  if (unfinishedHandOff(exploration)) return t("explore.handOffAgain");
  return key ? t("explore.handOff", { key }) : t("explore.handOffBoard");
}

export function UnfinishedHandOff({
  exploration,
}: Readonly<{ exploration: ExplorationPage["exploration"] }>) {
  const t = useTranslation().t;
  if (!unfinishedHandOff(exploration)) return null;
  return (
    <span className="max-w-[340px] text-xs leading-snug text-muted-foreground">
      {t("explore.handOffUnfinished")}
    </span>
  );
}

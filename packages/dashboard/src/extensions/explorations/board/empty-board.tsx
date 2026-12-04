// The empty board's one quiet line: Doodle draws here once it understands
// the idea. No card over the board and no list of steps: the chat shows
// what Doodle does.

import { useTranslation } from "react-i18next";

import { KOBOLDS } from "@/lib/kobolds";

export function EmptyBoard() {
  const t = useTranslation().t;
  const name = KOBOLDS.find((kobold) => kobold.id === "explorer")?.name ?? "";
  return (
    <p className="pointer-events-none absolute inset-x-0 top-6 z-[5] text-center text-[13px] text-muted-foreground">
      {t("explore.board.empty", { name })}
    </p>
  );
}

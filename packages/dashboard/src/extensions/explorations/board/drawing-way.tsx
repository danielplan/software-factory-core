// One of a few ways side by side (way A to D): picked on its card, a
// decision the team makes on the board and Doodle hears at once. Once one
// is picked, the others are removed from the board.

import { Check, Hand } from "lucide-react";
import { useTranslation } from "react-i18next";

export function WayPick({
  picked,
  pick,
}: Readonly<{ picked: boolean; pick: () => void }>) {
  const t = useTranslation().t;
  if (picked)
    return (
      <span className="flex h-6 items-center gap-1 rounded-full bg-solved px-2 text-[11.5px] font-medium text-solved-foreground">
        <Check aria-hidden className="size-3.5" />
        {t("sketch.way.picked")}
      </span>
    );
  return (
    <button
      type="button"
      className="nodrag flex h-6 items-center gap-1 rounded-full bg-blue px-2.5 text-[11.5px] font-medium text-white transition-opacity duration-200 hover:opacity-90"
      onClick={pick}
    >
      <Hand aria-hidden className="size-3.5" />
      {t("sketch.way.pick")}
    </button>
  );
}

// The caption under a drawing, a way above all: two or three short lines,
// what happens and the trade-off, kept short where Doodle writes them.
export function Caption({
  lines,
}: Readonly<{ lines: readonly string[] | undefined }>) {
  if (!lines?.length) return null;
  return (
    <div className="mt-2 grid gap-0.5 border-t border-line-soft pt-2 text-[12.5px] leading-snug text-foreground-2">
      {lines.map((line, at) => (
        <p key={at} className="m-0 break-words">
          {line}
        </p>
      ))}
    </div>
  );
}

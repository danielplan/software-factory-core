// One of a few ways side by side (way A, B, C): picked on its card, a
// decision the team makes on the board and Doodle hears at once. Once one
// is picked, the others fold away, greyed, as not picked; they can still
// be opened to look at.

import { Check, ChevronDown, Hand } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export function WayPick({
  picked,
  aside,
  pick,
}: Readonly<{ picked: boolean; aside: boolean; pick: () => void }>) {
  const t = useTranslation().t;
  if (aside)
    return (
      <span className="flex h-6 items-center rounded-full bg-hover px-2 text-[11.5px] font-medium text-faint">
        {t("sketch.way.notPicked")}
      </span>
    );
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

// A way not picked: folded and greyed, opened to look at it again.
export function Aside({
  aside,
  children,
}: Readonly<{ aside: boolean; children: ReactNode }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  if (!aside) return <>{children}</>;
  return (
    <div className="grid gap-2">
      <button
        type="button"
        aria-expanded={open}
        className="nodrag flex items-center gap-1 justify-self-start rounded-full px-2 py-0.5 text-[11.5px] text-label transition-colors duration-200 hover:bg-hover"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <ChevronDown
          aria-hidden
          className={cn(
            "size-3.5 transition-transform duration-200",
            open && "rotate-180",
          )}
        />
        {t(open ? "sketch.way.hide" : "sketch.way.show")}
      </button>
      {open && <div className="opacity-60 grayscale">{children}</div>}
    </div>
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

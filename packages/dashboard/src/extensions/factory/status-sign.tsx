// The sign on a board card: one small coloured chip, icon and a few words,
// top right, only when the card is in a special case (building, asking,
// paused, held, stuck, a clash, a hint sent, waiting). The column names the
// stage, so a plain card shows none. Where it is built and the whole
// sentence are on hover. It pops in; the Building hammer bobs (only with
// motion allowed).

import {
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CircleQuestionMark,
  GitPullRequestArrow,
  Hammer,
  Hourglass,
  type LucideIcon,
  MessageCircle,
  Pause,
  RefreshCw,
} from "lucide-react";

import { cn } from "@/lib/utils";

import type { Chip, ChipKind } from "./card-chip";
import type { Tint } from "./sign-look";

export const LOOK: Record<Tint, string> = {
  blue: "bg-blue/10 text-blue",
  amber: "bg-warning/15 text-[#9a6412]",
  grey: "bg-ground text-muted-foreground",
  red: "bg-type-bug/10 text-type-bug",
  green: "bg-success/12 text-solved-foreground",
};

export const ICONS: Record<ChipKind, LucideIcon> = {
  building: Hammer,
  asks: MessageCircle,
  paused: Pause,
  held: Hourglass,
  stuck: CircleAlert,
  "no-sign": Hourglass,
  clash: GitPullRequestArrow,
  "not-proven": CircleQuestionMark,
  ready: CircleCheck,
  safe: CircleCheck,
  "try-first": CircleQuestionMark,
  "check-again": RefreshCw,
  broken: CircleAlert,
  hint: MessageCircle,
  waiting: Hourglass,
  unfinished: CircleDashed,
};

export function StatusSign({
  chip,
  className,
}: Readonly<{ chip: Chip; className?: string }>) {
  const Icon = ICONS[chip.kind];
  return (
    <span
      title={chip.title}
      className={cn(
        "inline-flex h-5 min-w-0 items-center gap-1 rounded-md px-1.5 text-xs font-medium motion-safe:animate-pop",
        LOOK[chip.tint],
        className,
      )}
    >
      <Icon
        aria-hidden
        strokeWidth={2.2}
        className={cn(
          "size-3.5 flex-none",
          chip.kind === "building" && "motion-safe:animate-bob",
        )}
      />
      <span className="truncate">
        {chip.parts.main}
        {chip.parts.rest !== null && (
          <>
            {" "}
            <span className="font-normal opacity-70">{chip.parts.rest}</span>
          </>
        )}
      </span>
    </span>
  );
}

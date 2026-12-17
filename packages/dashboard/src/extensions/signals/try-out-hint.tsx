// The small hint on a signal's row about Sieve's try-out, so the team sees
// it without opening the signal: waiting, trying it out, or one of the three
// results, each in its own colour and its own words.

import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import { type TryOutHint, tryOutHint } from "./try-out-words";

const LOOK: Record<TryOutHint, string> = {
  waiting: "bg-wash text-muted-foreground",
  running: "bg-wash text-blue",
  seen: "bg-solved text-solved-foreground",
  notSeen: "bg-wrong text-wrong-foreground",
  couldNot: "bg-solving text-solving-foreground",
};

export function TryOutHintPill({
  tryOut,
}: Readonly<{ tryOut: SortGroup["tryOut"] }>) {
  const t = useTranslation().t;
  const hint = tryOutHint(tryOut);
  if (!hint) return null;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full px-2 py-px text-[11.5px] font-semibold",
        LOOK[hint],
      )}
    >
      {hint === "running" && (
        <span
          aria-hidden
          className="size-1.5 flex-none rounded-full bg-current motion-safe:animate-pulse"
        />
      )}
      {t(`signals.sieve.tryOut.hint.${hint}`)}
    </span>
  );
}

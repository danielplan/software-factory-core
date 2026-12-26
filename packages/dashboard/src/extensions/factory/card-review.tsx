// A card in Review on the board: what the person should decide, the lines
// left open by name and, where Kobble merges itself, a small Merge. A card
// that clashes with main has its Merge on the clash line instead
// (conflict-box.tsx).

import { GitMerge } from "lucide-react";
import { createContext, use } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";

import { useMerge } from "./use-merge";
import { askBeforeMerge, type Ask } from "./verdict-sign";

// Whether Kobble merges a pull request itself here.
export const MergesHere = createContext(false);

export function ReviewOnCard({ card }: Readonly<{ card: FactoryCard }>) {
  const t = useTranslation().t;
  const merges = use(MergesHere);
  const open = card.proven?.open ?? [];
  const canMerge =
    merges &&
    card.pullRequestState === "open" &&
    !card.conflict &&
    !card.merging;
  return (
    <>
      {card.verdict?.say && (
        <p className="w-full text-xs leading-[1.4] break-words">
          {card.verdict.say}
        </p>
      )}
      {open.length > 0 && (
        <ul className="grid w-full gap-0.5 text-xs leading-[1.4] break-words text-muted-foreground">
          {open.map((line, at) => (
            <li key={`${String(at)}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {canMerge && (
        <SmallMerge
          number={card.number}
          ask={askBeforeMerge(t, card.proven, card.verdict)}
        />
      )}
    </>
  );
}

function SmallMerge({
  number,
  ask,
}: Readonly<{ number: number; ask: Ask | null }>) {
  const t = useTranslation().t;
  const merge = useMerge(number, ask, () => undefined);
  return (
    <span
      className="grid w-full gap-1.5"
      onClick={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
      }}
    >
      <Button
        size="pill-sm"
        variant="outline"
        className="w-fit"
        busy={merge.busy}
        onClick={merge.press}
      >
        <GitMerge aria-hidden />
        {t(merge.busy ? "factory.panel.merging" : "factory.panel.merge")}
      </Button>
      {merge.ask}
      {merge.problem && (
        <span className="text-xs text-destructive">{merge.problem}</span>
      )}
    </span>
  );
}

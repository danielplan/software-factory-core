// A card on the Factory board, opened beside it on a click. A quiet card: its
// number with the type as a small coloured icon (its name on hover), its
// title, and only for a special case one small chip top right (building,
// asking, paused, a hint sent, waiting, a clash: status-sign.tsx). The column
// names the stage. A started card says on which computer it is; the one this
// computer is building has a blue edge and Bolt saying what he does now
// (card-building.tsx; the step by step is in the card's panel). The
// exploration it came from and the account are in its panel, not here.
// In Review: what was proven and Merge (card-review.tsx), Merge and Resolve when
// it clashes with main, and while it is merged a line saying where the merge is.

import { createContext, memo, use } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";
import { TYPES } from "@/components/card-type";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { BOLT_NAME } from "./bolt";
import { BoltSays, WhereLine } from "./card-building";
import { chipOf } from "./card-chip";
import { buildsHere, whereLine } from "./card-where";
import { ConflictBox, ResolvingLine } from "./conflict-box";
import { ReviewOnCard } from "./card-review";
import { FixMarks } from "./fix-marks";
import { MergingLine } from "./merging-line";
import { ProvenSign } from "./proven-sign";
import { pauseLine } from "./sign-look";
import { StatusSign } from "./status-sign";
import { useStepNamer } from "./use-flow";

// A card on the board: it rises in after the ones above it, lifts a little
// under the pointer and presses down on a click (with motion allowed); a
// click opens it beside the board (card-panel.tsx). Memoized: a card whose
// content is the same object as before (the page keeps what did not change,
// api/query.ts) is not drawn again, so it keeps its hover, its place and its
// rise-in is not played again.
export const Card = memo(function Card({
  card,
  at,
  now,
  column,
}: Readonly<{
  card: FactoryCard;
  at: number;
  now: string | null;
  // The column it stands in: a card in Review or Done says Try it's word.
  column?: string;
}>) {
  const t = useTranslation().t;
  const open = use(OpenCard);
  const building = now !== null;
  const chip = chipOf(card, building, t, undefined, useStepNamer());
  const here = buildsHere(card, now);
  const where = whereLine(card, here, t);
  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open(card.number);
        }
      }}
      className={cn(
        "flex flex-none cursor-pointer flex-col items-start gap-1.5 rounded-lg border bg-card px-3 py-2.5 text-left",
        "transition-[border-color,box-shadow,transform] duration-150 ease-out hover:border-[#d4d4da]",
        "motion-safe:animate-rise motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-card",
        "motion-safe:active:translate-y-0 motion-safe:active:scale-[0.985]",
        card.conflict ? "border-type-bug/50" : "border-border",
        // Built here: a still blue edge, over the others.
        here && "border-blue hover:border-blue",
      )}
      style={{ animationDelay: `${String(Math.min(at, 8) * 45)}ms` }}
      onClick={() => {
        open(card.number);
      }}
    >
      <span className="flex w-full min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <TypeMark type={card.type} />
        <span className="flex-none">#{card.number}</span>
        <FixMarks marks={card.marks} />
        <HeadSigns card={card} chip={chip} column={column} />
      </span>
      <span className="text-[13px] leading-[1.35] break-words">
        {card.title}
      </span>
      {column === "review" && <ReviewOnCard card={card} />}
      <PausedFor sign={card.sign} />
      <WaitsFor cards={card.waitsFor} />
      {column !== "review" && card.answered && (
        <Answered answer={card.answered} />
      )}
      {here && <BoltSays step={now ?? ""} />}
      {where && <WhereLine where={where} />}
      <Clashing card={card} building={building} />
    </div>
  );
});

// The owner's answer to the card's question, on its way with the builder.
function Answered({ answer }: Readonly<{ answer: string }>) {
  const t = useTranslation().t;
  return (
    <span className="text-xs leading-[1.4] break-words text-muted-foreground">
      {t("factory.card.answered", { name: BOLT_NAME, answer })}
    </span>
  );
}

// The open cards a card of To do waits for, in a line.
function WaitsFor({ cards }: Readonly<{ cards: FactoryCard["waitsFor"] }>) {
  const t = useTranslation().t;
  if (cards.length === 0) return null;
  const list = cards.map((one) => `#${String(one)}`).join(", ");
  return (
    <span className="text-xs leading-[1.4] text-muted-foreground">
      {t("factory.order.waitsFor", { cards: list })}
    </span>
  );
}

// The card's type as a small coloured icon beside its number; its name is
// the tooltip (and the icon's label), no word on the card.
function TypeMark({ type }: Readonly<{ type: FactoryCard["type"] }>) {
  const t = useTranslation().t;
  const shown = TYPES.find((one) => one.id === type);
  if (!shown) return null;
  const name = t(`factory.types.${shown.id}`);
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span role="img" aria-label={name} className="inline-flex flex-none">
          <shown.Icon aria-hidden className={cn("size-3.5", shown.ink)} />
        </span>
      </TooltipTrigger>
      <TooltipContent>{name}</TooltipContent>
    </Tooltip>
  );
}

// Opens a card beside the board.
export const OpenCard = createContext<(number: number) => void>(
  () => undefined,
);

// A clash with main (Merge and Resolve) in Review; while merged, where the
// merge is. A card an older Kobble sent back to settle a clash says so quietly.
function Clashing({
  card,
  building,
}: Readonly<{ card: FactoryCard; building: boolean }>) {
  return (
    <>
      {card.conflict && !building && <ConflictBox number={card.number} />}
      {card.merging && (
        <MergingLine number={card.number} merging={card.merging} />
      )}
      {card.resolving && <ResolvingLine />}
    </>
  );
}

// Top right: the card's special case and, in Review and Done, Try it's word.
function HeadSigns({
  card,
  chip,
  column,
}: Readonly<{
  card: FactoryCard;
  chip: ReturnType<typeof chipOf>;
  column: string | undefined;
}>) {
  return (
    <>
      {chip && <StatusSign chip={chip} className="ml-auto" />}
      {(column === "review" || column === "done") && (
        <ProvenSign
          proven={card.proven}
          verdict={card.verdict}
          done={column === "done"}
          className="ml-auto"
        />
      )}
    </>
  );
}

// What a paused card waits for, in a line.
function PausedFor({ sign }: Readonly<{ sign: FactoryCard["sign"] }>) {
  const t = useTranslation().t;
  if (sign?.state !== "paused") return null;
  return (
    <span className="text-xs leading-[1.4] text-muted-foreground">
      {pauseLine(sign, t)}
    </span>
  );
}

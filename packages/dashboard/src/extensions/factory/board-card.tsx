// A card on the Factory board, opened beside it on a click. A quiet card: its
// number with the type as a small coloured icon (its name on hover), its
// title, and only for a special case one small chip top right (building,
// asking, paused, a hint sent, waiting, a clash: status-sign.tsx). The column
// names the stage. A started card says on which computer it is; the one this
// computer is building has a blue edge and Bolt saying what he does now
// (card-building.tsx; the step by step is in the card's panel). The
// exploration it came from and the account are in its panel, not here.
// With a pull request: its link, Merge and Resolve when it clashes with main,
// and while it is merged a line saying where the merge is.

import { ArrowUpRight, GitPullRequest } from "lucide-react";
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

import { BoltSays, WhereLine } from "./card-building";
import { chipOf } from "./card-chip";
import { buildsHere, whereLine } from "./card-where";
import { ConflictBox, ResolvingLine } from "./conflict-box";
import { FixMarks } from "./fix-marks";
import { MergingLine } from "./merging-line";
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
}: Readonly<{ card: FactoryCard; at: number; now: string | null }>) {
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
        {chip && <StatusSign chip={chip} className="ml-auto" />}
      </span>
      <span className="text-[13px] leading-[1.35] break-words">
        {card.title}
      </span>
      {card.notSeen && card.notSeen.count > 0 && (
        <NotSeenLine seen={card.notSeen} />
      )}
      <Learned rules={card.learned} />
      <WaitsFor cards={card.waitsFor} />
      {here && <BoltSays step={now ?? ""} />}
      {where && <WhereLine where={where} />}
      <PullRequest card={card} building={building} />
    </div>
  );
});

// What was not seen, in one short line under the title: the first one in the
// product's words and, with more, "and 2 more". The whole sentence wraps; it
// is never cut.
function NotSeenLine({
  seen,
}: Readonly<{ seen: NonNullable<FactoryCard["notSeen"]> }>) {
  const t = useTranslation().t;
  const more = seen.count - 1;
  return (
    <span className="grid w-full gap-0.5 text-xs leading-[1.4] break-words text-muted-foreground">
      <span>{seen.line}</span>
      {more > 0 && (
        <span className="font-medium">
          {t("factory.card.notSeenMore", { count: more })}
        </span>
      )}
    </span>
  );
}

// The design rules the card's run learned, a line each, whole; no line when
// there is none.
function Learned({ rules }: Readonly<{ rules: FactoryCard["learned"] }>) {
  const t = useTranslation().t;
  return rules.map((rule) => (
    <span key={rule} className="text-xs leading-[1.4] break-words">
      {t("factory.card.learned", { rule })}
    </span>
  ));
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

// The card's pull request, in the colour of its state, and Merge and Resolve
// when it clashes with main in Review; while merged, where the merge is. A
// card an older Kobble sent back to settle a clash says so quietly.
function PullRequest({
  card,
  building,
}: Readonly<{ card: FactoryCard; building: boolean }>) {
  return (
    <>
      <PullRequestLink
        url={card.pullRequest}
        state={card.conflict ? "conflict" : (card.pullRequestState ?? null)}
      />
      {card.conflict && !building && <ConflictBox number={card.number} />}
      {card.merging && (
        <MergingLine number={card.number} merging={card.merging} />
      )}
      {card.resolving && <ResolvingLine />}
    </>
  );
}

// How a pull request's button looks in each state: green when it is ready
// for review, grey as a draft or closed, purple once merged, red when it
// clashes with main.
const PR_LOOKS: Record<PrLook, string> = {
  open: "border-success/30 bg-success/8 text-solved-foreground",
  draft: "border-border bg-card text-muted-foreground",
  merged: "border-merged/30 bg-merged/8 text-merged",
  closed: "border-border bg-card text-muted-foreground line-through",
  conflict: "border-type-bug/30 bg-type-bug/8 text-type-bug",
};
type PrLook = "open" | "draft" | "merged" | "closed" | "conflict";

// The card's pull request, a click away, without opening the card, in the
// colour of its state; a merged one says Merged on the link.
function PullRequestLink({
  url,
  state,
}: Readonly<{ url: string | null; state: PrLook | null }>) {
  const t = useTranslation().t;
  if (!url) return null;
  return (
    <a
      href={url}
      draggable={false}
      target="_blank"
      rel="noreferrer"
      title={state ? t(`factory.prStates.${state}`) : undefined}
      onClick={(event) => {
        event.stopPropagation();
      }}
      className={cn(
        "inline-flex h-[24px] items-center gap-1.5 rounded-md border px-2 text-xs font-medium hover:brightness-95",
        PR_LOOKS[state ?? "draft"],
      )}
    >
      <GitPullRequest aria-hidden className="size-3.5" />
      {state === "merged"
        ? t("factory.prStates.merged")
        : t("factory.panel.pullRequest")}
      <ArrowUpRight aria-hidden className="size-3 opacity-60" />
    </a>
  );
}

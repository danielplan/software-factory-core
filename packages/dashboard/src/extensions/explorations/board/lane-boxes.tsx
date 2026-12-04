// The versions in a prototype's lane (lane.ts, lane-size.ts): an earlier
// version as a small frozen picture with its number and what changed, and
// Explore from here and Go back; the tip of a live row as the running app,
// with Open, the phone and, while variants are compared, Pick this; the
// stub that lists the folded versions; and the lines between them.

import type { TFunction } from "i18next";
import { Handle, Position } from "@xyflow/react";
import { ExternalLink, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import type { Lane, LaneBox } from "./lane";
import type { LaneSize, Rect } from "./lane-size";
import {
  type VersionActs,
  VersionButtons,
  VersionList,
  Thumb,
  whatOf,
} from "./prototype-history";
import { OnYourPhone } from "./prototype-phone";
import { Shown, shownOf } from "./prototype-view";
import type { Made } from "./history-rows";

export type Tip = {
  made: Made;
  run: VersionRun | undefined;
  state: string;
  // Starts it, when it can be started now.
  start: (() => Promise<unknown>) | null;
  // Picks a variant: the others go (none while there is one way).
  pick: ((variant: string) => void) | null;
};

// The lines between the versions, the fork marked, and the hidden handle
// the choice's arrow finds it by (floating-edge.tsx).
export function LaneLines({ size }: Readonly<{ size: LaneSize }>) {
  return (
    <>
      <svg
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 overflow-visible text-faint"
        width={size.width}
        height={size.height}
      >
        {size.paths.map((one) => (
          <path
            key={one.key}
            d={one.d}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        ))}
        {size.fork && (
          // The fork, where the choice's arrow points.
          <circle cx={size.fork.x} cy={size.fork.y} r={4} fill="currentColor" />
        )}
      </svg>
      {size.fork && (
        <Handle
          id="fork"
          type="target"
          position={Position.Left}
          className="opacity-0"
          style={{ left: size.fork.x, top: size.fork.y }}
        />
      )}
    </>
  );
}

const placed = (rect: Rect) => ({
  left: rect.x,
  top: rect.y,
  width: rect.width,
  height: rect.height,
});

// The folded versions: a stub that opens their list.
export function Earlier({
  rows,
  rect,
  acts,
  startsFrom,
}: Readonly<{
  rows: Lane["folded"];
  rect: Rect;
  acts: VersionActs;
  startsFrom: string | undefined;
}>) {
  const t = useTranslation().t;
  const count = rows.filter((one) => one.number !== null).length;
  return (
    <Collapsible className="nodrag nowheel absolute" style={placed(rect)}>
      <CollapsibleTrigger className="grid size-full place-items-center content-center gap-1.5 rounded-[12px] border border-dashed border-line bg-surface/70 p-2 text-center text-xs text-muted-foreground hover:text-foreground">
        <Layers aria-hidden className="size-4" />
        {t("explore.board.versions.earlier", { count })}
      </CollapsibleTrigger>
      <CollapsibleContent className="absolute top-full left-0 z-20 mt-2 w-[380px] rounded-[12px] border border-line-soft bg-card p-2 shadow-[0_12px_32px_-12px_rgb(20_24_36/0.35)]">
        <VersionList rows={rows} acts={acts} startsFrom={startsFrom} />
      </CollapsibleContent>
    </Collapsible>
  );
}

// The version's name in the lane: its variant's letter and its number.
function nameOf(box: LaneBox, t: TFunction): string {
  const number = t("explore.board.lane.version", { n: box.row?.number ?? 1 });
  return box.variant ? `${box.variant} ${number}` : number;
}

// An earlier version: frozen, a picture, its number, what changed.
export function FrozenBox({
  box,
  rect,
  acts,
}: Readonly<{ box: LaneBox; rect: Rect; acts: VersionActs }>) {
  const t = useTranslation().t;
  const { row } = box;
  if (!row) return null;
  return (
    <article
      aria-label={nameOf(box, t)}
      className={cn(
        "nodrag absolute grid content-start gap-1 rounded-[12px] border border-line-soft bg-card p-2 text-xs shadow-[0_1px_2px_rgb(20_24_36/0.04)]",
        box.startsHere && "ring-2 ring-blue ring-offset-2",
      )}
      style={placed(rect)}
    >
      <Picked box={box} />
      <Thumb row={{ ...row, picture: box.picture }} wide />
      <span className="font-semibold text-foreground">{nameOf(box, t)}</span>
      <p className="line-clamp-2 text-foreground-2">{whatOf(row, t)}</p>
      {row.version.commit && (
        <VersionButtons
          commit={row.version.commit}
          acts={acts}
          startsHere={box.startsHere}
        />
      )}
    </article>
  );
}

// What was picked over what, on the fork into the variant kept.
function Picked({ box }: Readonly<{ box: LaneBox }>) {
  const t = useTranslation().t;
  if (!box.picked) return null;
  return (
    <span className="absolute -top-0.5 left-2 z-10 max-w-[90%] -translate-y-full truncate rounded-full bg-[#e3f5ee] px-1.5 text-[11px] font-medium text-[#197653]">
      {whatOf(box.picked, t)}
    </span>
  );
}

// "Keep A, drop B": what picking this row's variant does.
function keepWords(
  variants: readonly { key: string }[] | undefined,
  keep: string | undefined,
  t: TFunction,
  language: string,
): string {
  const drop = (variants ?? [])
    .map((one) => one.key)
    .filter((key) => key !== keep);
  return t("explore.board.lane.pick", {
    keep,
    drop: new Intl.ListFormat(language, { type: "conjunction" }).format(drop),
  });
}

// The tip of a live row: the running app (its variant), Open, the phone,
// and a quiet "Keep A, drop B" while variants are compared.
export function LiveTip({
  box,
  rect,
  tip,
}: Readonly<{ box: LaneBox; rect: Rect; tip: Tip }>) {
  const { t, i18n } = useTranslation();
  const { made, run } = tip;
  const about = made.variants?.find((one) => one.key === box.variant);
  const title = [made.key, box.variant, about?.name]
    .filter(Boolean)
    .join(" · ");
  const shown = shownOf(run, made.opens, {
    variant: box.variant,
    state: tip.state,
  });
  const url = shown?.state === "running" ? shown.url : null;
  return (
    <article
      aria-label={nameOf(box, t)}
      className="absolute grid content-start gap-1.5"
      style={placed(rect)}
    >
      <div className="flex min-w-0 items-center gap-1.5 text-xs">
        <span className="flex-none font-semibold text-foreground">
          {nameOf(box, t)}
        </span>
        <span className="min-w-0 truncate text-muted-foreground">
          {about ? about.name : box.row && whatOf(box.row, t)}
        </span>
      </div>
      <Shown
        run={run}
        shown={shown}
        title={title}
        at={(box.variant || made.key).charCodeAt(0) - 65}
        start={tip.start}
        picture={box.picture}
      />
      <div className="flex items-center gap-1.5">
        {url && (
          <Button size="sm" variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden />
              {t("explore.board.versions.open")}
            </a>
          </Button>
        )}
        <OnYourPhone
          run={run}
          title={title}
          {...(box.variant ? { variant: box.variant } : {})}
        />
        {tip.pick && (
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto"
            disabled={run?.making === true}
            title={t("explore.board.lane.pickHint")}
            onClick={() => {
              tip.pick?.(box.variant);
            }}
          >
            {keepWords(made.variants, box.variant, t, i18n.language)}
          </Button>
        )}
      </div>
    </article>
  );
}

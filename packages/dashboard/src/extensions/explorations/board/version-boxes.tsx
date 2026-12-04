// A prototype's earlier versions on the board, left of its card (the
// current version), the newest on the right: each a small box with its
// picture, what changed and the variants chosen just before it, with
// Explore from here and Go back; the older ones folded into a stub that
// lists them. Arrows lead into each version from the one it was made on
// (version-trail.ts). Only the current version runs.

import { Check, Layers } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { momentIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import {
  type VersionActs,
  VersionButtons,
  VersionList,
  Thumb,
  whatOf,
} from "./prototype-history";
import { ARC, BOX, type Box, STUB, type Trail } from "./version-trail";

export function VersionTrail({
  trail,
  acts,
  startsFrom,
}: Readonly<{
  trail: Trail;
  acts: VersionActs;
  startsFrom: string | undefined;
}>) {
  if (trail.width === 0) return null;
  return (
    <>
      <Arrows trail={trail} />
      {trail.folded.length > 0 && (
        <Earlier trail={trail} acts={acts} startsFrom={startsFrom} />
      )}
      {trail.boxes.map((box) => (
        <VersionBox key={box.row.version.commit} box={box} acts={acts} />
      ))}
    </>
  );
}

// The versions folded: a stub that opens their list.
function Earlier({
  trail,
  acts,
  startsFrom,
}: Readonly<{
  trail: Trail;
  acts: VersionActs;
  startsFrom: string | undefined;
}>) {
  const t = useTranslation().t;
  const count = trail.folded.filter((one) => one.number !== null).length;
  return (
    <Collapsible
      className="nodrag nowheel relative flex-none"
      style={{ width: STUB }}
    >
      <CollapsibleTrigger className="grid h-[150px] w-full place-items-center content-center gap-1.5 rounded-[12px] border border-dashed border-line bg-surface/70 p-2 text-center text-xs text-muted-foreground hover:text-foreground">
        <Layers aria-hidden className="size-4" />
        {t("explore.board.versions.earlier", { count })}
      </CollapsibleTrigger>
      <CollapsibleContent className="absolute top-full left-0 z-20 mt-2 w-[380px] rounded-[12px] border border-line-soft bg-card p-2 shadow-[0_12px_32px_-12px_rgb(20_24_36/0.35)]">
        <VersionList rows={trail.folded} acts={acts} startsFrom={startsFrom} />
      </CollapsibleContent>
    </Collapsible>
  );
}

// An earlier version: its picture, number, when, what changed, the
// variants chosen just before it, and what can be done with it.
function VersionBox({ box, acts }: Readonly<{ box: Box; acts: VersionActs }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const { row } = box;
  return (
    <article
      aria-label={t("explore.board.versions.version", { n: row.number })}
      className={cn(
        "nodrag grid flex-none content-start gap-1.5 rounded-[12px] border border-line-soft bg-card p-2.5 text-xs shadow-[0_1px_2px_rgb(20_24_36/0.04)]",
        box.startsHere && "ring-2 ring-blue ring-offset-2",
      )}
      style={{ width: BOX }}
    >
      <Thumb row={row} wide />
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-foreground">
          {t("explore.board.versions.version", { n: row.number })}
        </span>
        <span className="text-faint">{momentIn(locale, row.version.at)}</span>
      </div>
      {box.startsHere && (
        <span className="justify-self-start rounded-full bg-[#e6eeff] px-1.5 text-[11px] font-medium text-[#2f5bb7]">
          {t("explore.board.versions.startsHere")}
        </span>
      )}
      <p className="line-clamp-3 text-foreground-2">{whatOf(row, t)}</p>
      {box.choices.map((choice) => (
        <p
          key={choice.version.at}
          className="flex items-start gap-1 text-muted-foreground"
        >
          <Check
            aria-hidden
            className="mt-0.5 size-3 flex-none text-[#197653]"
          />
          <span className="line-clamp-2">{whatOf(choice, t)}</span>
        </p>
      ))}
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

// The arrows into each version from the one it was made on: straight
// between neighbours, over the boxes when it skips some.
function Arrows({ trail }: Readonly<{ trail: Trail }>) {
  const t = useTranslation().t;
  const { slots } = trail;
  const end = slots.at(-1);
  if (!end) return null;
  const width = end.x + end.width;
  const level = ARC + 64;
  const path = (from: number, to: number) => {
    const a = slots[from];
    const b = slots[to];
    if (!a || !b) return "";
    if (to === from + 1)
      return ["M", a.x + a.width + 4, level, "H", b.x - 6].join(" ");
    const x1 = a.x + a.width / 2;
    const x2 = b.x + Math.min(b.width / 2, 48);
    return ["M", x1, ARC - 2, "C", x1, 2, x2, 2, x2, ARC - 6].join(" ");
  };
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 overflow-visible text-faint"
      width={width}
      height={ARC + 80}
    >
      <defs>
        <marker
          id="version-arrow"
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L8 4 L0 8 z" fill="currentColor" />
        </marker>
      </defs>
      {trail.arrows.map(({ from, to, folded }) => (
        <g key={`${String(from)}-${String(to)}`}>
          <path
            d={path(from, to)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            markerEnd="url(#version-arrow)"
          />
          {folded !== null && to !== from + 1 && (
            <text
              x={
                (slots[to]?.x ?? 0) +
                Math.min((slots[to]?.width ?? 0) / 2, 48) +
                8
              }
              y={ARC - 10}
              textAnchor="start"
              className="fill-muted-foreground text-[11px]"
            >
              {t("explore.board.versions.fromVersion", { n: folded })}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

// On the current version's card, when it has earlier ones: its number, the
// variants chosen just before it, and the earlier version the next change
// starts from, if the team explores from one (with back to this one).
export function CurrentVersion({
  trail,
  startsFrom,
  acts,
}: Readonly<{
  trail: Trail;
  startsFrom: string | undefined;
  acts: VersionActs;
}>) {
  const t = useTranslation().t;
  const { current } = trail;
  if (!current || trail.width === 0) return null;
  const from = [...trail.boxes.map((box) => box.row), ...trail.folded].find(
    (row) => startsFrom !== undefined && row.version.commit === startsFrom,
  );
  return (
    <div className="grid gap-1 text-xs">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="flex-none font-semibold whitespace-nowrap text-foreground">
          {t("explore.board.versions.version", { n: current.row.number })}
        </span>
        <span className="flex-none rounded-full bg-[#e3f5ee] px-1.5 text-[11px] font-medium text-[#197653]">
          {t("explore.board.versions.current")}
        </span>
        <span className="min-w-0 truncate text-muted-foreground">
          {whatOf(current.row, t)}
        </span>
      </div>
      {current.choices.map((choice) => (
        <p
          key={choice.version.at}
          className="flex items-center gap-1 text-muted-foreground"
        >
          <Check aria-hidden className="size-3 flex-none text-[#197653]" />
          {whatOf(choice, t)}
        </p>
      ))}
      {from && (
        <p className="flex items-center gap-1.5 rounded-[8px] bg-[#e6eeff] px-2 py-1 text-[#2f5bb7]">
          {t("explore.board.versions.startsFrom", { n: from.number })}
          <button
            type="button"
            className="ml-auto font-medium underline-offset-2 hover:underline disabled:opacity-50"
            disabled={!acts.can}
            onClick={() => {
              acts.onExplore("");
            }}
          >
            {t("explore.board.versions.notHere")}
          </button>
        </p>
      )}
    </div>
  );
}

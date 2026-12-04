// The live ideas in a prototype's lane (lane.ts, lane-size.ts): each the
// running app, with its changes, Open, the phone and, while ideas are
// compared, a quiet "Keep A, drop B"; and the lines between the ideas.
// The ideas the team went on from are in idea-boxes.tsx.

import type { TFunction } from "i18next";
import { Handle, Position } from "@xyflow/react";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";

import { Changes, ideaName, Picked, placed } from "./idea-boxes";
import type { LaneBox } from "./lane";
import type { LaneSize, Rect } from "./lane-size";
import type { VersionActs } from "./prototype-history";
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
  // Going back to one of its changes.
  acts: VersionActs;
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
      aria-label={ideaName(box, made)}
      className="absolute grid content-start gap-1.5"
      style={placed(rect)}
    >
      <div className="flex min-w-0 items-center gap-2 text-xs">
        <span className="min-w-0 truncate font-semibold text-foreground">
          {ideaName(box, made)}
        </span>
        <Changes idea={box.idea} acts={tip.acts} />
        <Picked idea={box.idea} />
      </div>
      <Shown
        run={run}
        shown={shown}
        title={title}
        at={(box.variant || made.key).charCodeAt(0) - 65}
        start={tip.start}
        picture={box.picture}
      />
      <div className="flex flex-wrap items-center gap-1.5">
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

// The live ideas in a prototype's lane (lane.ts, lane-size.ts): each the
// running app, with its changes, Open, the phone and, while ideas are
// compared, "Choose this one"; and the lines between the ideas.
// The ideas the team went on from are in idea-boxes.tsx.

import { Handle, Position } from "@xyflow/react";
import { CircleCheck, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";

import { Changes, ideaName, Picked, placed } from "./idea-boxes";
import type { LaneBox } from "./lane";
import type { LaneSize, Rect } from "./lane-size";
import type { VersionActs } from "./prototype-history";
import { IconTip } from "./icon-tip";
import { OnYourPhone, PhoneShows } from "./prototype-phone";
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
  // Show on your phone: the phones that follow the board show this
  // variant (only with variants to switch between).
  toPhone: ((variant: string) => void) | null;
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

// The tip of a live row: the running app (its variant), Open, the phone,
// and "Choose this one" while ideas are compared.
export function LiveTip({
  box,
  rect,
  tip,
}: Readonly<{ box: LaneBox; rect: Rect; tip: Tip }>) {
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
      <div className="flex min-w-0 items-center gap-2 text-xs empty:hidden">
        {/* Compared, each idea is a card titled with its name already. */}
        {!tip.pick && (
          <span className="min-w-0 truncate font-semibold text-foreground">
            {ideaName(box, made)}
          </span>
        )}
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
      <TipButtons box={box} tip={tip} url={url} title={title} />
      <PhoneShows run={tip.run} variant={box.variant} />
    </article>
  );
}

// Under the running app, in one row: Open and the phone; while ideas are
// compared, "Choose this one" first, with Open and the phone as icons (their
// words in tooltips), so the row never wraps.
function TipButtons({
  box,
  tip,
  url,
  title,
}: Readonly<{ box: LaneBox; tip: Tip; url: string | null; title: string }>) {
  const { t } = useTranslation();
  const compact = tip.pick !== null;
  const open = t("explore.board.versions.open");
  return (
    <div className="flex items-center gap-1.5">
      {tip.pick && (
        <Button
          size="sm"
          variant="outline"
          className="mr-auto"
          disabled={tip.run?.making === true}
          title={t("explore.board.lane.pickHint")}
          onClick={() => {
            tip.pick?.(box.variant);
          }}
        >
          <CircleCheck aria-hidden />
          {t("explore.board.lane.pick")}
        </Button>
      )}
      {url &&
        (compact ? (
          <IconTip words={open}>
            <Button
              size="icon-sm"
              variant="outline"
              className="size-[30px]"
              aria-label={open}
              asChild
            >
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden />
              </a>
            </Button>
          </IconTip>
        ) : (
          <Button size="sm" variant="outline" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden />
              {open}
            </a>
          </Button>
        ))}
      <OnYourPhone
        run={tip.run}
        title={title}
        compact={compact}
        {...(box.variant ? { variant: box.variant } : {})}
        {...(tip.toPhone && box.variant
          ? { toPhone: () => tip.toPhone?.(box.variant) }
          : {})}
      />
    </div>
  );
}

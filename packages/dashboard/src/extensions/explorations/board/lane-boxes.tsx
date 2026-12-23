// The live ideas in a prototype's lane (lane.ts, lane-size.ts): each the
// running app, with the phone and, while ideas are compared, "Choose
// this one"; and the lines between the ideas. No line above the app: the
// card's title already says what it is, and its changes and what was kept
// over what are told on the ideas the team went on from.
// The ideas the team went on from are in idea-boxes.tsx.

import { Handle, Position } from "@xyflow/react";
import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";

import { ideaName, placed } from "./idea-boxes";
import type { LaneBox } from "./lane";
import type { LaneSize, Rect } from "./lane-size";
import type { VersionActs } from "./prototype-history";
import { OnYourPhone, PhoneShows } from "./prototype-phone";
import { Shown, shownOf } from "./prototype-view";
import type { Made } from "./history-rows";

export type Tip = {
  made: Made;
  run: VersionRun | undefined;
  // Where it opens: a moment's address, and the state asked of the page.
  at: { state: string; address?: string };
  // Starts it, when it can be started now.
  start: (() => Promise<unknown>) | null;
  // Starts it over with its data made again (the project's reset command).
  startOver: (() => Promise<unknown>) | null;
  // Picks a variant: the others go (none while there is one way).
  pick: ((variant: string) => void) | null;
  // Show on your phone: the phones that follow the board show this
  // variant (only with variants to switch between).
  toPhone: ((variant: string) => void) | null;
  // Going back to one of its changes.
  acts: VersionActs;
  // The State row, for the Bigger view to show too (none without states).
  row: ReactNode;
  // The name of the data being made for a switch, while it starts again.
  dataMade: string | null;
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

// The tip of a live row: the running app (its variant), the phone,
// and "Choose this one" while ideas are compared.
export function LiveTip({
  box,
  rect,
  tip,
}: Readonly<{ box: LaneBox; rect: Rect; tip: Tip }>) {
  const { made, run } = tip;
  // "A: Keep it on the phone", "A, B: By email": the prototype and its idea.
  const title = `${made.key}${box.variant ? ", " : ": "}${ideaName(box, made)}`;
  const shown = shownOf(run, made.opens, {
    variant: box.variant,
    ...tip.at,
  });
  return (
    <article
      aria-label={ideaName(box, made)}
      className="absolute grid content-start gap-1.5"
      style={placed(rect)}
    >
      <Shown
        run={run}
        shown={shown}
        title={title}
        at={(box.variant || made.key).charCodeAt(0) - 65}
        start={tip.start}
        startOver={tip.startOver}
        row={tip.row}
        dataMade={tip.dataMade}
        picture={box.picture}
      />
      <TipButtons box={box} tip={tip} title={title} />
      <PhoneShows run={tip.run} variant={box.variant} />
    </article>
  );
}

// Under the running app, in one row: "Pick this way" while ideas are
// compared, and Show on your phone. Open, Bigger and Start over are icons in
// the picture's corner (prototype-actions.tsx).
function TipButtons({
  box,
  tip,
  title,
}: Readonly<{ box: LaneBox; tip: Tip; title: string }>) {
  const { t } = useTranslation();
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
      <OnYourPhone
        run={tip.run}
        title={title}
        compact={tip.pick !== null}
        {...(box.variant ? { variant: box.variant } : {})}
        {...(tip.toPhone && box.variant
          ? { toPhone: () => tip.toPhone?.(box.variant) }
          : {})}
      />
    </div>
  );
}

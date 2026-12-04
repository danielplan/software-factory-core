// A prototype on the board: one framed lane, titled with its name, that
// moves as one and keeps where a person put it. Inside, its versions run
// left to right like a git graph (lane.ts, lane-size.ts, lane-boxes.tsx):
// earlier ones as small frozen pictures, the tip of the live row running
// (with Open and the phone); variants fork the lane, one row each, each tip
// with Pick this. Under the lane, a slim footer: the made-up data shown,
// how it runs (Starting…, Ready, Doesn't start and why,
// prototype-run-state.tsx), the earlier version the next change starts
// from, and its last persona test. Build this (on its bar) agrees to build
// it; with variants, one is picked first. With one version and one way it
// is just its live card, lightly framed.

import { Link } from "react-router";
import type { TFunction } from "i18next";
import type { NodeProps } from "@xyflow/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { TestResult } from "@/api/client";
import { cn } from "@/lib/utils";

import { BuildThis } from "./build-this";
import { Frame, useBoardDo } from "./frame";
import { TestIt } from "./test-it";
import { States } from "./prototype-states";
import type { VersionActs } from "./prototype-history";
import { type Lane, laneOf } from "./lane";
import type { Made } from "./history-rows";
import { laneSize, laneWidth } from "./lane-size";
import { Earlier, FrozenBox, LaneLines, LiveTip, type Tip } from "./lane-boxes";
import { RunState } from "./prototype-run-state";
import { StartNotes, startNotes } from "./start-setup";
import type { ThingNode } from "./nodes";

function testWords(
  test: TestResult,
  b: TFunction,
): { words: string; dot: string } {
  if (test.status === "done")
    return {
      words: b("explore.board.stepsAsExpected", {
        good: test.asExpected,
        all: test.steps,
      }),
      dot: test.asExpected === test.steps ? "bg-success" : "bg-destructive",
    };
  if (test.status === "failed")
    return { words: b("explore.board.testUnfinished"), dot: "bg-faint" };
  return { words: b("explore.board.testing"), dot: "bg-blue" };
}

export function PrototypeNode({ data }: NodeProps<ThingNode>) {
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  const [state, setState] = useState("");
  if (thing.kind !== "prototype") return null;
  const run = page.runs.find((one) => one.version === thing.key);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const tryStart = () => act("open", { key: thing.key });
  const notes = startNotes(thing, run);
  const lane = laneOf(thing, page.exploration.id);
  const { acts, tip } = playOf(thing, act, {
    open,
    run,
    state,
    start: open && notes.reason === null ? tryStart : null,
    variants: lane.variants,
  });
  const one =
    lane.variants.length > 1 ? null : (thing.variants?.[0]?.key ?? "");
  return (
    <Frame
      data={data}
      title={thing.name}
      tag={thing.key}
      width={laneWidth(lane)}
      glow={run?.making === true}
      action={one !== null && <BuildThis data={data} variant={one} />}
    >
      <LaneArea
        lane={lane}
        tip={tip}
        acts={acts}
        startsFrom={thing.startsFrom}
      />
      <States states={thing.states ?? []} shown={state} onPick={setState} />
      <StartNotes notes={notes} retry={tryStart} />
      <RunState run={run} retry={tryStart} />
      <StartsFrom lane={lane} startsFrom={thing.startsFrom} acts={acts} />
      <div className="flex min-h-7 items-center justify-between gap-2 empty:hidden">
        <LastTest test={page.tests[thing.key] ?? null} />
        <TestIt page={page} prototype={thing.key} />
      </div>
    </Frame>
  );
}

// What can be done in the lane: on an earlier version (go back, explore
// from it) and on a live tip (start it, pick its variant).
function playOf(
  made: Made,
  act: ReturnType<typeof useBoardDo>,
  on: Omit<Tip, "made" | "pick"> & { open: boolean; variants: string[] },
): { acts: VersionActs; tip: Tip } {
  const acts: VersionActs = {
    can: on.open,
    onGoBack: (commit) => void act("go-back", { key: made.key, commit }),
    onExplore: (commit) => void act("explore-from", { key: made.key, commit }),
  };
  const pick =
    on.open && on.variants.length > 1
      ? (variant: string) =>
          void act("choose-variant", { key: made.key, variant })
      : null;
  return {
    acts,
    tip: { made, run: on.run, state: on.state, start: on.start, pick },
  };
}

// The lane: its versions where lane-size.ts puts them, joined by lines.
function LaneArea({
  lane,
  tip,
  acts,
  startsFrom,
}: Readonly<{
  lane: Lane;
  tip: Tip;
  acts: VersionActs;
  startsFrom: string | undefined;
}>) {
  const size = laneSize(lane);
  const stub = size.at.get("stub");
  return (
    <div
      className="relative"
      style={{ width: size.width, height: size.height }}
    >
      <LaneLines size={size} />
      {stub && (
        <Earlier
          rows={lane.folded}
          rect={stub}
          acts={acts}
          startsFrom={startsFrom}
        />
      )}
      {lane.boxes.map((box) => {
        const rect = size.at.get(box.id);
        if (!rect) return null;
        return box.live ? (
          <LiveTip key={box.id} box={box} rect={rect} tip={tip} />
        ) : (
          <FrozenBox key={box.id} box={box} rect={rect} acts={acts} />
        );
      })}
    </div>
  );
}

// The earlier version the next change starts from, with back to the tip.
function StartsFrom({
  lane,
  startsFrom,
  acts,
}: Readonly<{
  lane: Lane;
  startsFrom: string | undefined;
  acts: VersionActs;
}>) {
  const t = useTranslation().t;
  if (!startsFrom) return null;
  const from = [
    ...lane.boxes.flatMap((box) => (box.row ? [box.row] : [])),
    ...lane.folded,
  ].find((row) => row.version.commit === startsFrom);
  if (!from) return null;
  return (
    <p className="flex items-center gap-1.5 rounded-[8px] bg-[#e6eeff] px-2 py-1 text-xs text-[#2f5bb7]">
      {t("explore.board.versions.startsFrom", { n: from.number })}
      <button
        type="button"
        className="nodrag ml-auto font-medium underline-offset-2 hover:underline disabled:opacity-50"
        disabled={!acts.can}
        onClick={() => {
          acts.onExplore("");
        }}
      >
        {t("explore.board.versions.notHere")}
      </button>
    </p>
  );
}

// Its last persona test, in a line that opens it.
function LastTest({ test }: Readonly<{ test: TestResult | null }>) {
  const t = useTranslation().t;
  const result = test ? testWords(test, t) : null;
  return (
    <>
      {test && result && (
        <Link
          className="nodrag flex gap-1.5 text-xs"
          to={`/personas/${encodeURIComponent(test.persona)}/tests/${test.id}`}
        >
          <span
            className={cn("mt-[5px] size-2 flex-none rounded-full", result.dot)}
          />
          {result.words}
        </Link>
      )}
    </>
  );
}

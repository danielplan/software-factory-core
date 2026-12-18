// A prototype on the board: one framed lane, titled with its name, that
// moves as one and keeps where a person put it. Inside, its ideas run left
// to right (ideas.ts, lane.ts, lane-size.ts): the ideas the team went on
// from as small pictures with their changes (idea-boxes.tsx), then the
// idea live now, running, with Open and the phone; ideas compared side by
// side fork the lane, one row each, each with "Choose this one"
// (lane-boxes.tsx). Under the lane, a slim footer: the made-up data shown,
// how it runs (Starting…, Ready, Doesn't start and why,
// prototype-run-state.tsx) and its last persona test. On its bar, Get Expert
// opinion. Handed off, the only prototype is the one built (or the one
// Doodle agreed); with ideas compared, one is kept first. With one idea it
// is just its live card, lightly framed.

import { Link } from "react-router";
import type { TFunction } from "i18next";
import type { NodeProps } from "@xyflow/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { TestResult } from "@/api/client";
import { cn } from "@/lib/utils";

import { AskExpert } from "../expert/ask-expert";
import { Frame, useBoardDo } from "./frame";
import { LeftOut, StateRow } from "./prototype-state-row";
import { situationOf } from "./situation-view";
import {
  type Entry,
  dataBroughtBy,
  openedAt,
  shownKey,
  stateEntries,
} from "./state-row";
import type { VersionActs } from "./prototype-history";
import { laneOfIdea } from "./idea-cards";
import { type Lane, laneOf } from "./lane";
import type { Made } from "./history-rows";
import { laneSize, laneWidth } from "./lane-size";
import { ScreenContext } from "./screen-kind";
import { SwitchContext } from "./switch-reload";
import { LaneLines, LiveTip, type Tip } from "./lane-boxes";
import { Earlier, FrozenBox } from "./idea-boxes";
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
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const [picked, setPicked] = useState("");
  // A click on the moment already shown opens it again: the team may have
  // changed the page inside the frame since.
  const [again, setAgain] = useState(0);
  if (thing.kind !== "prototype") return null;
  const run = page.runs.find((one) => one.version === thing.key);
  // Older prototypes kept the maker's "States: none" as a state.
  const states = (thing.states ?? []).filter((name) => name !== "none");
  const current = situationOf(page.situations, run);
  const entries = stateEntries(page.situations, {
    moments: thing.moments ?? [],
    states,
    usual: t("explore.board.usualState"),
  });
  const shown = shownKey(entries, picked, current);
  // The page opens at the moment picked (or the first), else at the
  // situation the prototype is in when it names it as a state (?state=).
  const at = openedAt(page.situations, states, entries, shown, current);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const tryStart = () => act("open", { key: thing.key });
  const notes = startNotes(thing, run);
  const card = cardOf(thing, data);
  const { whole, lane } = card;
  const { acts, tip } = playOf(thing, act, {
    open,
    run,
    at,
    start: open && notes.reason === null ? tryStart : null,
    startOver:
      open && page.canStartOver
        ? () => act("start-over", { key: thing.key })
        : null,
    variants: whole.variants,
  });
  return (
    <Frame
      data={data}
      title={card.title}
      tag={card.tag}
      width={laneWidth(lane, thing.screen)}
      glow={run?.making === true}
      action={
        <AskExpert
          id={data.page.exploration.id}
          thing={thing.id}
          about={card.title}
        />
      }
    >
      <ScreenContext value={thing.screen}>
        <SwitchContext value={page.situations.switches + again}>
          <LaneArea lane={lane} tip={tip} acts={acts} />
        </SwitchContext>
      </ScreenContext>
      <StateRow
        entries={entries}
        shown={shown}
        onPick={(one: Entry) => {
          if (one.kind === "moment" && one.key === shown)
            setAgain((count) => count + 1);
          setPicked(one.key);
          // A set of data, or the data a moment opens with.
          const data =
            one.kind === "data"
              ? one.situation
              : dataBroughtBy(page.situations, states, one, current);
          if (data) void act("situation", { key: thing.key, situation: data });
        }}
      />
      <LeftOut screens={thing.leftOut ?? []} />
      <StartNotes notes={notes} retry={tryStart} />
      <RunState run={run} retry={tryStart} />
      <div className="flex min-h-7 items-center justify-between gap-2 empty:hidden">
        <LastTest test={page.tests[thing.key] ?? null} />
      </div>
    </Frame>
  );
}

// The card drawn: the whole prototype, or one idea compared (idea-cards.ts),
// named after its idea.
function cardOf(made: Made, data: ThingNode["data"]) {
  const whole = laneOf(made, data.page.exploration.id);
  const { idea } = data;
  if (!idea) return { whole, lane: whole, title: made.name, tag: made.key };
  const named = made.variants?.find((one) => one.key === idea.key);
  return {
    whole,
    lane: laneOfIdea(whole, idea.key, idea.first),
    title: named?.name ?? made.name,
    tag: idea.key,
  };
}

// What can be done in the lane: on an earlier version (go back, explore
// from it) and on a live tip (start it, pick its variant, show a variant
// on the phones that follow the board).
function playOf(
  made: Made,
  act: ReturnType<typeof useBoardDo>,
  on: Omit<Tip, "made" | "pick" | "toPhone" | "acts"> & {
    open: boolean;
    variants: string[];
  },
): { acts: VersionActs; tip: Tip } {
  const acts: VersionActs = {
    can: on.open,
    onGoBack: (commit) => void act("go-back", { key: made.key, commit }),
  };
  const pick =
    on.open && on.variants.length > 1
      ? (variant: string) =>
          void act("choose-variant", { key: made.key, variant })
      : null;
  const toPhone =
    on.variants.length > 1
      ? (variant: string) => void act("phone-shows", { key: made.key, variant })
      : null;
  return {
    acts,
    tip: {
      made,
      run: on.run,
      at: on.at,
      start: on.start,
      startOver: on.startOver,
      pick,
      toPhone,
      acts,
    },
  };
}

// The lane: its ideas where lane-size.ts puts them, joined by lines.
function LaneArea({
  lane,
  tip,
  acts,
}: Readonly<{ lane: Lane; tip: Tip; acts: VersionActs }>) {
  const size = laneSize(lane, tip.made.screen);
  const stub = size.at.get("stub");
  return (
    <div
      className="relative"
      style={{ width: size.width, height: size.height }}
    >
      <LaneLines size={size} />
      {stub && <Earlier ideas={lane.folded} rect={stub} acts={acts} />}
      {lane.boxes.map((box) => {
        const rect = size.at.get(box.id);
        if (!rect) return null;
        return box.live ? (
          <LiveTip key={box.id} box={box} rect={rect} tip={tip} />
        ) : (
          <FrozenBox
            key={box.id}
            box={box}
            rect={rect}
            made={tip.made}
            acts={acts}
          />
        );
      })}
    </div>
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

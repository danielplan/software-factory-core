// A prototype on the board. With variants (a choice's options, other
// ways), each is a box of its own side by side, with its own screen, Open,
// phone and Choose this one (variant-row.tsx); nothing switches between
// them. With one way only, what it is and its screen (prototype-view.tsx:
// the live app while it runs, at a desktop's size, shrunk; Bigger opens it
// full size; On your phone shows a QR code for the phone; being made, or a
// sketch with Start in its middle). Then the made-up data shown, how it
// runs (Starting…, Ready, Doesn't start and why, prototype-run-state.tsx)
// and its last persona test. The card is its current version; its earlier
// versions stand left of it, with arrows (version-trail.tsx). Build this
// (on its bar) agrees to build it; with variants, one is chosen first.

import { Link } from "react-router";
import type { TFunction } from "i18next";
import type { NodeProps } from "@xyflow/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { TestResult, VersionRun } from "@/api/client";
import { cn } from "@/lib/utils";

import { BuildThis } from "./build-this";
import { Frame, useBoardDo } from "./frame";
import { TestIt } from "./test-it";
import { OnYourPhone } from "./prototype-phone";
import { States } from "./prototype-states";
import { ShownVariant } from "./prototype-switches";
import type { VersionActs } from "./prototype-history";
import { cardWidth, type Made, variantCardsOf } from "./variant-cards";
import { ARC, GAP, trailOf } from "./version-trail";
import { CurrentVersion, VersionTrail } from "./version-boxes";
import { VariantBoxes } from "./variant-row";
import { Shown, shownOf } from "./prototype-view";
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

// A prototype with one way only, and what it is; none when it has
// variants to compare (each has a box of its own).
function oneWay(made: Made) {
  if ((made.variants?.length ?? 0) > 1) return null;
  const variant = made.variants?.[0];
  return { variant: variant?.key ?? "", about: variant ?? null };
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
  const start = open && notes.reason === null ? tryStart : null;
  const one = oneWay(thing);
  const trail = trailOf(thing, page.exploration.id);
  const acts: VersionActs = {
    can: open,
    onGoBack: (commit) => void act("go-back", { key: thing.key, commit }),
    onExplore: (commit) => void act("explore-from", { key: thing.key, commit }),
  };
  return (
    <div
      className={cn("relative flex items-start", !data.placed && "opacity-0")}
      style={{ gap: GAP, paddingTop: trail.width > 0 ? ARC : 0 }}
    >
      <VersionTrail trail={trail} acts={acts} startsFrom={thing.startsFrom} />
      <Frame
        data={data}
        title={thing.name}
        tag={thing.key}
        width={cardWidth(thing)}
        glow={run?.making === true}
        action={one && <BuildThis data={data} variant={one.variant} />}
      >
        <CurrentVersion
          trail={trail}
          startsFrom={thing.startsFrom}
          acts={acts}
        />
        <Ways
          made={thing}
          exploration={page.exploration.id}
          run={run}
          state={state}
          start={start}
          canChoose={open && !run?.making}
          onChoose={(key) => {
            void act("choose-variant", { key: thing.key, variant: key });
          }}
        />
        <States states={thing.states ?? []} shown={state} onPick={setState} />
        <StartNotes notes={notes} retry={tryStart} />
        <RunState run={run} retry={tryStart} />
        <div className="flex min-h-7 items-center justify-between gap-2">
          <LastTest test={page.tests[thing.key] ?? null} />
          <TestIt page={page} prototype={thing.key} />
        </div>
      </Frame>
    </div>
  );
}

// Its one way, or its variants side by side, each a box of its own.
function Ways({
  made,
  exploration,
  canChoose,
  onChoose,
  ...shown
}: Readonly<{
  made: Made;
  exploration: string;
  run: VersionRun | undefined;
  state: string;
  start: (() => Promise<unknown>) | null;
  canChoose: boolean;
  onChoose: (variant: string) => void;
}>) {
  if (oneWay(made)) return <OneWay made={made} {...shown} />;
  return (
    <VariantBoxes
      made={made}
      cards={variantCardsOf(made, exploration)}
      {...shown}
      canChoose={canChoose}
      onChoose={onChoose}
    />
  );
}

// A prototype with one way only: what it is, its screen and its phone.
function OneWay({
  made,
  run,
  state,
  start,
}: Readonly<{
  made: Made;
  run: VersionRun | undefined;
  state: string;
  start: (() => Promise<unknown>) | null;
}>) {
  const about = made.variants?.[0];
  const title = `${made.key} · ${made.name}`;
  return (
    <>
      <ShownVariant
        letter={about?.key}
        name={about?.name}
        difference={(about ?? made).difference}
      />
      <Shown
        run={run}
        shown={shownOf(run, made.opens, { variant: "", state })}
        title={title}
        at={made.key.charCodeAt(0) - 65}
        start={start}
      />
      <OnYourPhone run={run} title={title} />
    </>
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

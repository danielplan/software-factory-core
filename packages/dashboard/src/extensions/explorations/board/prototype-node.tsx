// A prototype on the board. With variants (a choice's options, other
// ways), each is a box of its own side by side, with its own screen, Open,
// phone and Choose this one (variant-row.tsx); nothing switches between
// them. With one way only, what it is and its screen (prototype-view.tsx:
// the live app while it runs, at a desktop's size, shrunk; Bigger opens it
// full size; On your phone shows a QR code for the phone; being made, or a
// sketch with Start in its middle). Then the made-up data shown, what odd
// thing happened, its last persona test, and its history, folded
// (prototype-history.tsx). Build this (on its bar) agrees to build it; with
// variants, one is chosen first.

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
import { PrototypeHistory } from "./prototype-history";
import { historyOf, type Made, variantCardsOf } from "./variant-cards";
import { VariantBoxes } from "./variant-row";
import { Shown, shownOf } from "./prototype-view";
import { StartNotes, startNotes } from "./start-setup";
import type { ThingNode } from "./nodes";

function stateWords(run: VersionRun | undefined, t: TFunction): string | null {
  if (!run) return null;
  // While Tinker makes it, its name tag says so: no "Starting…" under it.
  if (run.making) return null;
  if (run.state === "starting") return t("explore.starting");
  if (run.startProblem !== null) return null;
  if (run.state === "failed") return run.problem ?? t("explore.board.stopped");
  // Running or stopped: what is odd about it (not shared with the team).
  return run.problem;
}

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
  return (
    <Frame
      data={data}
      title={thing.name}
      tag={thing.key}
      glow={run?.making === true}
      action={one && <BuildThis data={data} variant={one.variant} />}
    >
      {one ? (
        <OneWay made={thing} run={run} state={state} start={start} />
      ) : (
        <VariantBoxes
          made={thing}
          cards={variantCardsOf(thing, page.exploration.id)}
          run={run}
          state={state}
          start={start}
          canChoose={open && !run?.making}
          onChoose={(key) => {
            void act("choose-variant", { key: thing.key, variant: key });
          }}
        />
      )}
      <States states={thing.states ?? []} shown={state} onPick={setState} />
      <StartNotes notes={notes} retry={tryStart} />
      <Odd run={run} />
      <div className="flex min-h-7 items-center justify-between gap-2">
        <LastTest test={page.tests[thing.key] ?? null} />
        <TestIt page={page} prototype={thing.key} />
      </div>
      <PrototypeHistory
        rows={historyOf(thing, page.exploration.id)}
        canGoBack={open}
        onGoBack={(commit) => {
          void act("go-back", { key: thing.key, commit });
        }}
      />
    </Frame>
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

// What odd thing happened to it, in a line.
function Odd({ run }: Readonly<{ run: VersionRun | undefined }>) {
  const words = stateWords(run, useTranslation().t);
  return words && <div className="text-xs text-foreground-2">{words}</div>;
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

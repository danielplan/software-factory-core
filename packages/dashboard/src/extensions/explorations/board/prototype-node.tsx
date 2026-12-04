// A prototype on the board. With variants (a choice's options, other
// ways), each is a card of its own under this one, with its own screen,
// Open, phone and Choose this one (variant-node.tsx); this card keeps what
// is the whole prototype's. With one way only, what it is and its screen (prototype-view.tsx:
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
import { type Made, PROTOTYPE_WIDTH } from "./variant-cards";
import { ARC, GAP, trailOf } from "./version-trail";
import { CurrentVersion, VersionTrail } from "./version-boxes";
import { useShownState } from "./shown-state";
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
// variants to compare (each has a card of its own).
function oneWay(made: Made) {
  if ((made.variants?.length ?? 0) > 1) return null;
  const variant = made.variants?.[0];
  return { variant: variant?.key ?? "", about: variant ?? null };
}

export function PrototypeNode({ data }: NodeProps<ThingNode>) {
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  const [state, setState] = useShownState(thing.id);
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
        width={PROTOTYPE_WIDTH}
        glow={run?.making === true}
        action={one && <BuildThis data={data} variant={one.variant} />}
      >
        <CurrentVersion
          trail={trail}
          startsFrom={thing.startsFrom}
          acts={acts}
        />
        {one ? (
          <OneWay made={thing} run={run} state={state} start={start} />
        ) : (
          <VariantsBelow made={thing} />
        )}
        <States states={thing.states ?? []} shown={state} onPick={setState} />
        <StartNotes notes={notes} retry={tryStart} />
        <RunState run={run} retry={tryStart} />
        <div className="flex min-h-7 items-center justify-between gap-2 empty:hidden">
          <LastTest test={page.tests[thing.key] ?? null} />
          <TestIt page={page} prototype={thing.key} />
        </div>
      </Frame>
    </div>
  );
}

// With variants to compare: each is a card of its own, under this one.
function VariantsBelow({ made }: Readonly<{ made: Made }>) {
  const t = useTranslation().t;
  const count = made.variants?.length ?? 0;
  return (
    <p className="text-xs text-muted-foreground">
      {t("explore.board.versions.variantsBelow", { count })}
    </p>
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

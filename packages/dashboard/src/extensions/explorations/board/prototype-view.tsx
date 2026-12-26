// A prototype's screen on the board, always the same size: the live app
// while it runs (on its branch, on the page the change is on, with the
// variant and data asked for in its address), Doodle at work before it
// runs, or a sketch (its newest picture, when there is one) with Start in
// its middle.

import { Play } from "lucide-react";
import { type ReactNode, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { BiggerPanel } from "./prototype-bigger";
import { Making } from "./prototype-making";
import { LiveScreen } from "./prototype-screen";
import { Starting } from "./prototype-starting";
import { frameClass, useScreenFrame } from "./screen-kind";
import { type Picked, shownUrl } from "./shown-url";

const TINTS = ["#cfe0ff", "#ffd6e2", "#d6f2e7"];

// The screen: the running app, or a sketch of one with Start in its middle
// (Starting… while it starts).
function Screen({
  run,
  at,
  title,
  start,
  startOver,
  onBigger,
  dataMade,
  making = false,
  picture,
}: Readonly<{
  run: VersionRun | undefined;
  at: number;
  title: string;
  start: (() => Promise<unknown>) | null;
  startOver: (() => Promise<unknown>) | null;
  onBigger: (() => void) | undefined;
  dataMade: string | null;
  making?: boolean;
  // Its newest picture, shown while it does not run.
  picture?: string | null;
}>) {
  const t = useTranslation().t;
  const frame = useScreenFrame();
  if (run?.state === "running" && run.url)
    return (
      <LiveScreen
        url={run.url}
        title={title}
        making={making}
        {...(onBigger ? { onBigger } : {})}
        startOver={startOver}
      />
    );
  const starting = run?.state === "starting";
  return (
    <div
      className={cn(
        "relative grid place-items-center overflow-hidden bg-[#f3f4f7]",
        frameClass(frame),
      )}
      style={frame.shown}
    >
      <Behind picture={picture} title={title} />
      {run?.state === "starting" && <Starting run={run} dataMade={dataMade} />}
      {start && !starting && (
        <Button
          size="pill"
          className="nodrag absolute z-10 gap-2 shadow-[0_8px_24px_-10px_rgb(20_24_36/0.45)]"
          onClick={start}
        >
          <Play aria-hidden className="size-4 fill-current" />{" "}
          {t("explore.start")}
        </Button>
      )}
      <div
        hidden={Boolean(picture)}
        className={cn(
          "flex h-36 w-[min(300px,80%)] flex-col gap-2.5 rounded-lg bg-card p-3.5 opacity-60 shadow-[0_1px_4px_rgb(0_0_0/0.1)]",
          starting && "motion-safe:animate-pulse",
        )}
      >
        <div
          className="h-[6px] w-1/2 rounded-[3px]"
          style={{ background: TINTS[at % TINTS.length] }}
        />
        {[0, 1, 2].map((line) => (
          <div key={line} className="h-2 rounded-[3px] bg-[#f0f1f4]" />
        ))}
      </div>
    </div>
  );
}

// Its newest picture, faint behind Start, while it does not run.
function Behind({
  picture,
  title,
}: Readonly<{ picture: string | null | undefined; title: string }>) {
  if (!picture) return null;
  return (
    <img
      src={picture}
      alt={title}
      className="absolute inset-0 size-full object-cover object-top opacity-80"
    />
  );
}

// What the frame shows: the live screen (with what the kobold does, while
// it is made), the kobold at work before it runs, or Start. The Bigger view
// is kept here, so it stays open while the prototype starts again for
// another state: it shows the starting card until the page is back.
export function Shown({
  run,
  shown,
  title,
  at,
  start,
  startOver,
  row,
  dataMade,
  picture = null,
  panel = true,
}: Readonly<{
  run: VersionRun | undefined;
  shown: VersionRun | undefined;
  title: string;
  at: number;
  start: (() => Promise<unknown>) | null;
  startOver: (() => Promise<unknown>) | null;
  // The State row, shown in the Bigger view too.
  row: ReactNode;
  // The name of the data being made for a state, while it starts again.
  dataMade: string | null;
  picture?: string | null;
  // Whether it offers Bigger (a card has Full screen instead).
  panel?: boolean;
}>) {
  const bigger = useBigger(startOver, panel);
  const live = run?.state === "running" && run.url !== null;
  return (
    <>
      {run?.making && !live ? (
        <Making />
      ) : (
        <Screen
          run={shown}
          at={at}
          title={title}
          start={start}
          startOver={bigger.over}
          onBigger={bigger.open}
          dataMade={dataMade}
          making={run?.making === true}
          picture={picture}
        />
      )}
      {bigger.big && (
        <BiggerView
          run={run}
          url={liveUrl(live, shown)}
          title={title}
          row={row}
          dataMade={dataMade}
          bigger={bigger}
        />
      )}
    </>
  );
}

// Whether the Bigger view is open. Starting over closes it: the card shows
// its starting state.
function useBigger(startOver: (() => Promise<unknown>) | null, panel: boolean) {
  const [big, setBig] = useState(false);
  const open = useCallback(() => {
    setBig(true);
  }, []);
  const close = useCallback(() => {
    setBig(false);
  }, []);
  const over = startOver
    ? () => {
        setBig(false);
        return startOver();
      }
    : null;
  return { big, open: panel ? open : undefined, close, over };
}

// The Bigger view: the page while it runs, the starting card while it starts
// again, and the State row either way.
function BiggerView({
  run,
  url,
  title,
  row,
  dataMade,
  bigger,
}: Readonly<{
  run: VersionRun | undefined;
  url: string | null;
  title: string;
  row: ReactNode;
  dataMade: string | null;
  bigger: ReturnType<typeof useBigger>;
}>) {
  const frame = useScreenFrame();
  return (
    <BiggerPanel
      url={url}
      title={title}
      kind={frame.phone ? "phone" : "desktop"}
      row={row}
      startOver={bigger.over}
      onClose={bigger.close}
      starting={
        run?.state === "starting" ? (
          <Starting run={run} dataMade={dataMade} />
        ) : null
      }
      making={run?.making === true}
    />
  );
}

const liveUrl = (live: boolean, shown: VersionRun | undefined) =>
  live ? (shown?.url ?? null) : null;

export function shownOf(
  run: VersionRun | undefined,
  opens: string | undefined,
  picked: Picked,
): VersionRun | undefined {
  return run?.url ? { ...run, url: shownUrl(run.url, opens, picked) } : run;
}

// Full screen: the running app over the whole board, the talk beside it. The
// exploration's bar goes away while it is open. The icon at the left or
// Escape leaves it; a key pressed inside the app cannot reach Kobble, so the
// button is always there.

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import type { ExplorationPage, VersionRun } from "@/api/client";

import { isQuestion } from "../../../../../core/src/kobble/ask.ts";
import type { AppCard } from "../running.ts";
import type { Address } from "./address-icons";
import { FullScreenBar } from "./full-screen-bar";
import { FullScreenApp } from "./full-screen-device";
import { MockedMenu, ShownMenu } from "./full-screen-menus";
import { useNote } from "./full-screen-note";
import { firstScreen, screensFor, type Screen } from "./full-screen-sizes";
import { useFullScreen } from "./full-screen-state";
import { versionsOf } from "./full-screen-versions";
import { useBoardDo } from "./frame";
import { RunState } from "./prototype-run-state";
import { useStage } from "./prototype-stage";
import { Starting } from "./prototype-starting";

// Whether Doodle asked something that is not answered yet.
function questionWaits(page: ExplorationPage): boolean {
  const ask = page.talk.messages.findLast(
    (one) => one.ask && isQuestion(one.ask),
  )?.ask;
  return Boolean(ask && isQuestion(ask) && !ask.answered);
}

export function FullScreenView({
  card,
  page,
  run,
  url,
  addresses,
  opens,
  onPick,
  retry,
  startOver,
}: Readonly<{
  card: AppCard;
  page: ExplorationPage;
  run: VersionRun | undefined;
  // The page shown; none while it does not run.
  url: string | null;
  addresses: readonly Address[];
  opens: string | undefined;
  onPick: (address: Address) => void;
  retry: () => Promise<unknown>;
  startOver: (() => Promise<unknown>) | null;
}>) {
  const t = useTranslation().t;
  const full = useFullScreen();
  const stage = useStage();
  const kind = card.screen ?? "desktop";
  const [screen, setScreen] = useState<Screen>(firstScreen(kind));
  const { note, startingOver } = useNote(run);
  const version = useVersionSteps(card, page, run);
  useEscape(full.close);
  const over = startOver
    ? () => {
        startingOver();
        void startOver();
      }
    : null;
  return createPortal(
    // The board under it reads none of its clicks.
    <section
      aria-label={t("explore.prototypePanel", { title: card.title })}
      className="absolute inset-0 z-30 flex cursor-auto flex-col bg-card outline-none"
      // Keys go to it once it opens, so Escape leaves it.
      tabIndex={-1}
      ref={focusIt}
      onClick={stop}
      onDoubleClick={stop}
      onMouseDown={stop}
      onPointerDown={stop}
    >
      <FullScreenBar
        title={card.title}
        onLeave={full.close}
        {...version}
        note={note}
        mocked={url && run?.mocks ? <MockedMenu mocks={run.mocks} /> : null}
        shown={
          <ShownMenu addresses={addresses} opens={opens} onPick={onPick} />
        }
        screens={screensFor(kind)}
        screen={screen}
        onScreen={setScreen}
        onStartOver={over}
        url={url}
        talk={full.talk}
        waiting={questionWaits(page)}
        onTalk={full.setTalk}
      />
      <div className="relative min-h-0 flex-1 bg-surface">
        {url ? (
          <FullScreenApp url={url} title={card.title} screen={screen} />
        ) : (
          <NotRunning run={run} retry={retry} />
        )}
      </div>
    </section>,
    stage ?? document.body,
  );
}

// The version the app shows, and going one step back or forth: a new change
// on top, as on the card.
function useVersionSteps(
  card: AppCard,
  page: ExplorationPage,
  run: VersionRun | undefined,
) {
  const act = useBoardDo(page.exploration.id);
  const [going, setGoing] = useState(false);
  return {
    versions: versionsOf(card.history ?? []),
    busy: going || run?.making === true,
    onVersion: (commit: string) => {
      setGoing(true);
      void act("go-back", { key: card.key, commit }).finally(() => {
        setGoing(false);
      });
    },
  };
}

// What shows in place of the page: it starting, or why it does not run.
function NotRunning({
  run,
  retry,
}: Readonly<{
  run: VersionRun | undefined;
  retry: () => Promise<unknown>;
}>) {
  return (
    <div className="grid size-full content-center justify-items-center gap-3 overflow-auto p-4">
      {run?.state === "starting" ? (
        <Starting run={run} dataMade={null} />
      ) : (
        <div className="w-full max-w-xl">
          <RunState run={run} retry={retry} />
        </div>
      )}
    </div>
  );
}

const focusIt = (section: HTMLElement | null) => {
  section?.focus();
};

const stop = (event: { stopPropagation: () => void }) => {
  event.stopPropagation();
};

// Escape leaves, unless it closed a list that was open.
function useEscape(close: () => void) {
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, [close]);
}

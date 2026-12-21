// An exploration in Sprocket's window: a change Sprocket handed to Doodle
// is planned there, on the page the person is on, without the canvas. In
// the bar, a line on how far it is; in the window, Doodle's chat with a
// strip for the plan; wide, the chat beside the plan, the estimate and Hand
// off. Something to see or compare (a prototype, choices) opens the canvas,
// the same exploration on its own page. Handed off, quietly (no progress
// screen), the window closes and a toast says where the card is; dropped,
// the window is Sprocket's again. One a page started (New exploration,
// Explore on a signal) is the same window with only the chat, the canvas
// hidden: it opens by itself when something is first drawn, chosen or built.

import { ArrowUpRight, Minus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { handOffProblem } from "@/i18n/server-texts";
import { useRead } from "@/api/query";
import { explorationPageSchema } from "@/api/schemas/explorations";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import type { DockProps } from "@/lib/page-module";

import { AreaMarks } from "./area-marks";
import { jumpsToCanvas, shownOnBoard } from "./dock-jump";
import { BarLine, Faces, HandOffRow, isOpen } from "./dock-parts";
import { BoardProblem } from "./board/board-problem";
import { useBoardDo } from "./board/frame";
import { ExpertLookingProvider } from "./expert/expert-looking";
import { handOffMissing } from "./hand-off-needs";
import { toastHandedOff } from "./hand-off-toast";
import { ShowOnBoardProvider } from "./show-on-board";
import { AREAS, stateOf, SpecPart } from "./spec-part";
import { ChatTab } from "./talk-panel";
import { TopBarPress } from "./top-bar-press";

export function ExplorationDock({
  id,
  size,
  onSize,
  chatFirst = false,
  onDone,
}: DockProps) {
  const { data } = useRead(
    `/api/kobble/exploration?id=${encodeURIComponent(id)}`,
    explorationPageSchema,
  );
  const navigate = useNavigate();
  const [problem, setProblem] = useState<string | null>(null);
  useGone(data?.exploration, onDone);
  const toCanvas = () => {
    onDone();
    void navigate(`/explorations/${encodeURIComponent(id)}`);
  };
  useChatFirst(id, chatFirst, data?.board.things, toCanvas);
  if (!data) return <Faces />;
  const open = isOpen(data.exploration.status);
  if (size === "bar" || !open)
    return (
      <BarLine
        page={data}
        onOpen={() => {
          onSize(open ? "window" : "bar");
        }}
        onDone={onDone}
      />
    );
  return (
    <BoardProblem value={setProblem}>
      <ShowOnBoardProvider>
        <ExpertLookingProvider thinking={data.expert.thinking}>
          <Head
            size={size}
            onShrink={() => {
              onSize("bar");
            }}
            onCanvas={toCanvas}
          />
          {size === "window" && (
            <Strip
              page={data}
              onCheck={() => {
                onSize("wide");
              }}
            />
          )}
          <OnBoard
            // The idea's own card is on every board: only what Doodle drew.
            count={
              data.board.things.filter((one) => one.kind !== "idea").length
            }
            onCanvas={toCanvas}
          />
          {problem && (
            <p className="mx-4 mt-2 rounded-lg bg-muted px-3 py-2 text-[12.5px] text-foreground-2">
              {problem}
            </p>
          )}
          <div className="flex min-h-0 flex-1">
            <Talk page={data} />
            {size === "wide" && <Plan page={data} onProblem={setProblem} />}
          </div>
        </ExpertLookingProvider>
      </ShowOnBoardProvider>
    </BoardProblem>
  );
}

// An exploration a page started: Doodle hears it is planned in the window
// (and takes its first look when there is an idea), and the window goes to
// the canvas the first time something is drawn, chosen or built (dock-jump.ts).
function useChatFirst(
  id: string,
  chatFirst: boolean,
  things: ExplorationPage["board"]["things"] | undefined,
  toCanvas: () => void,
) {
  // Once for each exploration: a second call (React's development double run
  // of an effect) would start Doodle's first look twice, and the second turn
  // closes the first.
  const told = useRef<string | null>(null);
  useEffect(() => {
    if (!chatFirst || told.current === id) return;
    told.current = id;
    post("/api/kobble/explorations/in-window", { id }).catch(() => undefined);
  }, [chatFirst, id]);
  const first = useRef<number | null>(null);
  const jumped = useRef(false);
  const now = things && shownOnBoard(things);
  useEffect(() => {
    if (now === undefined || jumped.current) return;
    first.current ??= now;
    if (!jumpsToCanvas({ chatFirst, first: first.current, now })) return;
    jumped.current = true;
    toCanvas();
  });
}

// Dropped or handed off while in the window (by Doodle too): the window is
// Sprocket's again; a hand-off says where its card is.
function useGone(
  exploration: ExplorationPage["exploration"] | undefined,
  onDone: () => void,
) {
  const t = useTranslation().t;
  const status = exploration?.status;
  const work = exploration?.work;
  const was = useRef(status);
  useEffect(() => {
    if (was.current && isOpen(was.current)) {
      if (status === "handed-off" && work) toastHandedOff(work, t);
      if (status === "dropped" || status === "handed-off") onDone();
    }
    was.current = status;
  }, [status, work, onDone, t]);
}

// The window's top: who is in it, Open the canvas (wide), and back to the
// bar.
function Head({
  size,
  onShrink,
  onCanvas,
}: Readonly<{
  size: DockProps["size"];
  onShrink: () => void;
  onCanvas: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <header className="flex flex-none items-center gap-2.5 border-b border-line-soft py-2.5 pr-2.5 pl-3">
      <Faces />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[13px] font-semibold">
          {t("explore.dock.who")}
        </span>
        <span className="truncate text-xs text-muted-foreground">
          {t("explore.dock.role")}
        </span>
      </span>
      {size === "wide" && (
        <button
          type="button"
          onClick={onCanvas}
          className="inline-flex items-center gap-1 px-1.5 text-[13px] font-medium text-[var(--merged)] hover:underline"
        >
          <ArrowUpRight aria-hidden className="size-4" />
          {t("explore.dock.canvas")}
        </button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("explore.dock.shrink")}
        title={t("explore.dock.shrink")}
        onClick={onShrink}
      >
        <Minus aria-hidden className="size-4" />
      </Button>
    </header>
  );
}

// The plan as a strip under the top, in the window: its title, how far
// each part is, and the way to check it.
function Strip({
  page,
  onCheck,
}: Readonly<{ page: ExplorationPage; onCheck: () => void }>) {
  const t = useTranslation().t;
  const ready = handOffMissing(page.board.things, page.unmade) === null;
  return (
    <button
      type="button"
      onClick={onCheck}
      className="flex w-full flex-none items-center gap-2.5 border-b border-line-soft bg-muted px-4 py-2 text-left text-[12.5px] motion-safe:animate-rise"
    >
      <span className="min-w-0 flex-1 font-semibold">
        {page.exploration.title}
      </span>
      <AreaMarks
        areas={{
          product: stateOf(page.card, "product"),
          uiux: stateOf(page.card, "uiux"),
          tech: stateOf(page.card, "tech"),
        }}
        compact
      />
      <span className="font-medium whitespace-nowrap text-blue">
        {ready ? t("explore.dock.check") : t("explore.dock.plan")}
      </span>
    </button>
  );
}

// What Doodle drew, which the window does not show: the canvas does.
function OnBoard({
  count,
  onCanvas,
}: Readonly<{ count: number; onCanvas: () => void }>) {
  const t = useTranslation().t;
  if (count === 0) return null;
  return (
    <div className="mx-3 mt-2.5 flex flex-none items-center gap-2.5 rounded-xl bg-[#f3eefc] px-3 py-2 text-[12.5px] text-[#4c2f8f] motion-safe:animate-rise">
      <span className="min-w-0 flex-1">
        {t("explore.dock.onBoard", { count })}
      </span>
      <button
        type="button"
        onClick={onCanvas}
        className="inline-flex flex-none items-center gap-1 rounded-full bg-card px-3 py-1 font-medium text-[var(--merged)] hover:underline"
      >
        <ArrowUpRight aria-hidden className="size-3.5" />
        {t("explore.dock.canvas")}
      </button>
    </div>
  );
}

// Doodle's chat, the same as on the canvas.
function Talk({ page }: Readonly<{ page: ExplorationPage }>) {
  const [refused, setRefused] = useState<string | null>(null);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <ChatTab
        page={page}
        refused={refused}
        open
        attached={[]}
        onSent={() => undefined}
        onDetach={() => undefined}
        onRefused={setRefused}
      />
    </div>
  );
}

// Wide: the plan beside the chat, each line to agree or change as on the
// canvas, with the estimate and Hand off.
function Plan({
  page,
  onProblem,
}: Readonly<{
  page: ExplorationPage;
  onProblem: (text: string | null) => void;
}>) {
  const t = useTranslation().t;
  const { exploration, card } = page;
  const act = useBoardDo(exploration.id);
  const [chosen, choose] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const press = (path: string, body: object) => {
    onProblem(null);
    setPending(path);
    post(`/api/kobble/explorations/${path}`, {
      id: exploration.id,
      ...body,
    })
      // Hand off is a turn for Doodle, answered in the chat beside; the
      // window closes (useGone) once the exploration is handed off.
      .catch((error: unknown) => {
        // The window stays open, with the problem in plain words.
        onProblem(handOffProblem(messageOf(error), t));
      })
      .finally(() => {
        setPending(null);
      });
  };
  return (
    <TopBarPress value={{ press, pending }}>
      <aside className="flex w-[380px] flex-none flex-col border-l border-line-soft bg-muted">
        <div className="grid min-h-0 flex-1 content-start gap-5 overflow-y-auto px-5 py-4">
          <header className="grid gap-1">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
              {exploration.title}
            </h2>
            {exploration.idea && (
              <div className="text-[13px] text-foreground-2">
                <Markdown text={exploration.idea} />
              </div>
            )}
          </header>
          {AREAS.map((area) => (
            <SpecPart
              key={area}
              area={area}
              card={card}
              open
              chosen={chosen}
              onChoose={choose}
              act={act}
            />
          ))}
        </div>
        <HandOffRow page={page} press={press} pending={pending} />
      </aside>
    </TopBarPress>
  );
}

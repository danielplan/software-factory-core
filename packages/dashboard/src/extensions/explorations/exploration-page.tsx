// One exploration: a bar at the top (back, its title, Drop, Hand off the
// agreed prototype), the canvas the kobold and the team work on (left), and
// the conversation with the kobold (right). The plan so far opens from a
// small Plan button in the top bar. Opening a new one starts it, and its
// prototype runs on the board by itself. Handed off or dropped, it closes.

import { Link, useNavigate } from "react-router";
import { Archive, ChevronLeft, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { handOffProblem } from "@/i18n/server-texts";
import { type ExplorationPage as Page, messageOf, post } from "@/api/client";
import { NoPage } from "@/components/layout/no-page";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";
import { useRead } from "@/api/query";
import { explorationPageSchema } from "@/api/schemas/explorations";

import { AgentButtons } from "./agent-buttons";
import { Board } from "./board/canvas";
import { BoardProblem } from "./board/board-problem";
import { PrototypeStage } from "./board/prototype-stage";
import { useLivePrototype } from "./board/live-prototype";
import { ExpertLookingProvider } from "./expert/expert-looking";
import { QuestionStrip } from "./goal-question";
import { handOffMissing, missingWords } from "./hand-off-needs";
import { toastHandedOff } from "./hand-off-toast";
import { UnfinishedHandOff, useHandOffWords } from "./unfinished-hand-off";
import { PlanButton } from "./plan-dialog";
import { ShowOnBoardProvider } from "./show-on-board";
import { useOnOwnTurn } from "./newest-own-turn";
import { TalkPanel } from "./side-panel";
import { pressHandOff, TopBarPress } from "./top-bar-press";

export function ExplorationPage({ id }: Readonly<{ id: string }>) {
  const t = useTranslation().t;
  const { data, problem, missing } = useRead(
    `/api/kobble/exploration?id=${encodeURIComponent(id)}`,
    explorationPageSchema,
  );
  const [said, say] = useState<string | null>(null);
  // The things a person attached to what they type next.
  const [attached, setAttached] = useState<string[]>([]);
  useOnOwnTurn(data?.talk.messages ?? [], setAttached);
  const { press, pending } = usePress(id, say);
  useFirstLook(id, data, say);
  useLivePrototype(data);
  useClosed(data?.exploration);
  // On the canvas, Doodle draws again: it is no longer in Sprocket's window.
  useEffect(() => {
    post("/api/kobble/explorations/on-canvas", { id }).catch(() => undefined);
  }, [id]);
  if (missing) return <NoPage />;
  if (!data)
    return problem ? (
      <ProblemBox title={t("explore.cannotRead")} text={problem} />
    ) : null;
  return (
    <div className="flex h-dvh flex-col">
      <TopBar page={data} press={press} pending={pending} />
      <QuestionStrip page={data} press={press} pending={pending} />
      <ShowOnBoardProvider>
        <TopBarPress value={{ press, pending }}>
          <ExpertLookingProvider thinking={data.expert.thinking}>
            <div className="relative flex min-h-0 flex-1 max-lg:flex-col">
              <BoardProblem value={say}>
                {/* What did not work shows over the canvas only, not the talk. */}
                <PrototypeStage className="relative flex min-h-0 min-w-0 flex-1">
                  {said && (
                    <div className="absolute inset-x-4 top-4 z-10 rounded-xl bg-card shadow-card">
                      <ProblemBox
                        title={t("explore.didNotWork")}
                        text={handOffProblem(said, t)}
                      />
                    </div>
                  )}
                  <Board
                    page={data}
                    attached={attached}
                    onPick={(thing) => {
                      setAttached((now) =>
                        now.includes(thing)
                          ? now.filter((one) => one !== thing)
                          : [...now, thing],
                      );
                    }}
                  />
                </PrototypeStage>
              </BoardProblem>
              <BoardProblem value={say}>
                <TalkPanel
                  page={data}
                  attached={attached}
                  onSent={() => {
                    setAttached([]);
                  }}
                  onDetach={(thing) => {
                    setAttached((now) => now.filter((one) => one !== thing));
                  }}
                />
              </BoardProblem>
            </div>
          </ExpertLookingProvider>
        </TopBarPress>
      </ShowOnBoardProvider>
    </div>
  );
}

// Opened for the first time, with an idea and no talk yet: Doodle takes its
// first look. A card's question waits for somebody to discuss it.
function useFirstLook(
  id: string,
  data: Page | null | undefined,
  say: (text: string) => void,
): void {
  const waiting =
    data?.exploration.status === "exploring" &&
    data.talk.messages.length === 0 &&
    data.exploration.idea !== "" &&
    !data.exploration.question;
  useEffect(() => {
    if (waiting)
      post("/api/kobble/explorations/start", { id }).catch((error: unknown) => {
        say(messageOf(error));
      });
  }, [waiting, id, say]);
}

// A button of the top bar: its work runs (the button shows busy), what did
// not work is said over the canvas. Dropped, it is done: back to the
// explorations. Hand off is a turn for Doodle (its check, then what they'll
// get): the page closes when the exploration is handed off (useClosed).
function usePress(id: string, say: (text: string | null) => void) {
  const navigate = useNavigate();
  const [pending, setPending] = useState<string | null>(null);
  const press = (path: string, body: object) => {
    say(null);
    setPending(path);
    post(`/api/kobble/explorations/${path}`, {
      id,
      ...body,
    })
      .then(() => {
        if (path === "drop") void navigate("/explorations");
      })
      .catch((error: unknown) => {
        say(messageOf(error));
      })
      .finally(() => {
        setPending(null);
      });
  };
  return { press, pending };
}

// Handed off or dropped while open (by the kobold too), it closes: back to
// the explorations, and a hand-off says where its card is.
function useClosed(exploration: Page["exploration"] | undefined): void {
  const t = useTranslation().t;
  const status = exploration?.status;
  const work = exploration?.work;
  const was = useRef(status);
  const navigate = useNavigate();
  useEffect(() => {
    // Waiting or kept for later too: Build now hands off from there.
    const open = (one: string | undefined) =>
      one === "exploring" || one === "waiting" || one === "later";
    if (open(was.current) && status && !open(status)) {
      if (status === "handed-off" && work) toastHandedOff(work, t);
      void navigate("/explorations");
    }
    was.current = status;
  }, [status, work, navigate, t]);
}

// Hand off the agreed prototype, or, without one (an idea that changes no
// screen), the board's agreed choices and notes; off, with the reason in
// words beside it, until the board has them; busy while it is handed off,
// also after the page was opened again.
function HandOffButton({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { board } = page;
  const agreed = board.things.find(
    (one) => one.kind === "prototype" && one.agreed,
  );
  const key = agreed?.kind === "prototype" ? agreed.key : "";
  // What the board still lacks, said next to the button: a switched-off
  // button shows no tooltip, so the words are on the page. Prototypes never
  // made are left out, as the server leaves them out.
  const missing = handOffMissing(board.things, page.unmade);
  const busy = pending === "hand-off-check" || page.handingOff;
  const words = useHandOffWords(page.exploration, key);
  return (
    <>
      {missing && !busy && (
        <span
          id="hand-off-missing"
          className="max-w-[320px] text-xs leading-snug text-muted-foreground"
        >
          {missingWords(t, missing)}
        </span>
      )}
      <Button
        size="pill-sm"
        busy={busy}
        disabled={missing !== null || pending !== null || page.handingOff}
        aria-describedby={missing ? "hand-off-missing" : undefined}
        onClick={() => {
          pressHandOff(press, t);
        }}
      >
        <Send aria-hidden />
        {busy ? t("explore.handingOff") : words}
      </Button>
    </>
  );
}

function TopBar({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  // The button whose work runs now.
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { exploration } = page;
  const open = exploration.status === "exploring";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-border bg-card px-6 py-4 max-sm:px-4 max-sm:py-3">
      <Link
        to="/explorations"
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue"
      >
        <ChevronLeft aria-hidden className="size-[15px]" strokeWidth={2.2} />
        {t("shell.pages.explore")}
      </Link>
      <span className="text-[12.5px] text-muted-foreground">/</span>
      {/* The title keeps a reading width: on a narrow screen the buttons
          go to the next line rather than squeeze it a word per line. */}
      <span
        title={exploration.title}
        className="min-w-40 flex-1 truncate text-[15px] font-semibold"
      >
        {exploration.title}
      </span>
      <UnfinishedHandOff exploration={exploration} />
      {open ? (
        <>
          <PlanButton page={page} />
          <AgentButtons />
          <Button
            variant="ring"
            size="pill-sm"
            busy={pending === "drop"}
            disabled={pending !== null}
            onClick={() => {
              press("drop", {});
            }}
          >
            <Archive aria-hidden />
            {pending === "drop" ? t("explore.dropping") : t("explore.drop")}
          </Button>
          {!exploration.question && (
            <HandOffButton page={page} press={press} pending={pending} />
          )}
        </>
      ) : (
        <span className="inline-flex h-[22px] items-center rounded-md bg-wash px-2.5 text-xs font-medium text-wash-foreground">
          {exploration.work
            ? t("explore.handedOffAs", { number: exploration.work })
            : t("explore.dropped")}
        </span>
      )}
    </div>
  );
}

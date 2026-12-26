// One exploration: a bar at the top (back, its title, Drop, Hand off the
// agreed prototype), the canvas the kobold and the team work on (left), and
// the conversation with the kobold (right). The plan so far opens from a
// small Plan button in the top bar. Opening a new one starts it, and its
// prototype runs on the board by itself. Handed off or dropped, it closes.

import { useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { handOffProblem } from "@/i18n/server-texts";
import { type ExplorationPage as Page, messageOf, post } from "@/api/client";
import { NoPage } from "@/components/layout/no-page";
import { ProblemBox } from "@/components/layout/problem-box";
import { useRead } from "@/api/query";
import { explorationPageSchema } from "@/api/schemas/explorations";

import { Board } from "./board/canvas";
import { BoardProblem } from "./board/board-problem";
import { PrototypeStage } from "./board/prototype-stage";
import {
  FullScreenContext,
  useFullScreenState,
} from "./board/full-screen-state";
import { useLivePrototype } from "./board/live-prototype";
import { ExpertLookingProvider } from "./expert/expert-looking";
import { QuestionStrip } from "./goal-question";
import { toastHandedOff } from "./hand-off-toast";
import { PlanView } from "./plan-view";
import { PlanShown } from "./show-plan";
import { ShowOnBoardProvider } from "./show-on-board";
import { useOnOwnTurn } from "./newest-own-turn";
import { TalkPanel } from "./side-panel";
import { AgentPanels } from "./agent-buttons";
import { TopBarPress } from "./top-bar-press";
import { TopBar } from "./top-bar";

export function ExplorationPage({ id }: Readonly<{ id: string }>) {
  const t = useTranslation().t;
  const { data, problem, missing } = useRead(
    `/api/kobble/exploration?id=${encodeURIComponent(id)}`,
    explorationPageSchema,
  );
  const [said, say] = useState<string | null>(null);
  const { press, pending } = usePress(id, say);
  useFirstLook(id, data, say);
  const [plan, setPlan] = useState(false);
  // Full screen takes the bar away and covers the board.
  const full = useFullScreenState();
  const showPlan = (shown: boolean) => {
    if (shown) full.close();
    setPlan(shown);
  };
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
    <AgentPanels>
      <div className="flex h-dvh flex-col">
        {full.key === null && (
          <>
            <TopBar
              page={data}
              press={press}
              pending={pending}
              plan={plan}
              onPlan={() => {
                setPlan((now) => !now);
              }}
            />
            <QuestionStrip page={data} press={press} pending={pending} />
          </>
        )}
        <ShowOnBoardProvider>
          <TopBarPress value={{ press, pending }}>
            <ExpertLookingProvider thinking={data.expert.thinking}>
              <PlanShown value={showPlan}>
                <FullScreenContext value={full}>
                  <Workspace
                    page={data}
                    plan={plan}
                    said={said}
                    say={say}
                    talk={full.talk}
                    onClosePlan={() => {
                      setPlan(false);
                    }}
                  />
                </FullScreenContext>
              </PlanShown>
            </ExpertLookingProvider>
          </TopBarPress>
        </ShowOnBoardProvider>
      </div>
    </AgentPanels>
  );
}

// The board (or, in its place, the plan) and the talk beside it.
function Workspace({
  page,
  plan,
  said,
  say,
  talk,
  onClosePlan,
}: Readonly<{
  page: Page;
  plan: boolean;
  said: string | null;
  say: (text: string | null) => void;
  // Hidden while full screen has the whole width; what is typed stays.
  talk: boolean;
  onClosePlan: () => void;
}>) {
  const t = useTranslation().t;
  // What a person attached to what they type next.
  const [attached, setAttached] = useState<string[]>([]);
  useOnOwnTurn(page.talk.messages, setAttached);
  // The plan's paragraph it is about.
  const [about, setAbout] = useState<string | null>(null);
  return (
    <div className="relative flex min-h-0 flex-1 max-lg:flex-col">
      <BoardProblem value={say}>
        {/* What did not work shows over the canvas only, not the talk. */}
        <PrototypeStage className="relative flex min-h-0 min-w-0 flex-1">
          {plan && (
            <div className="absolute inset-0 z-20 flex">
              <PlanView
                page={page}
                onShowCard={onClosePlan}
                onAbout={(words) => {
                  setAbout(words);
                  // On a phone the plan covers the talk: back to it.
                  if (window.matchMedia("(max-width: 639px)").matches)
                    onClosePlan();
                }}
              />
            </div>
          )}
          {said && (
            <div className="absolute inset-x-4 top-4 z-10 rounded-xl bg-card shadow-card">
              <ProblemBox
                title={t("explore.didNotWork")}
                text={handOffProblem(said, t)}
              />
            </div>
          )}
          <Board
            page={page}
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
      <div className={talkClass(plan, talk)}>
        <BoardProblem value={say}>
          <TalkPanel
            page={page}
            attached={attached}
            about={about}
            onDropAbout={() => {
              setAbout(null);
            }}
            onSent={() => {
              setAttached([]);
              setAbout(null);
            }}
            onDetach={(thing) => {
              setAttached((now) => now.filter((one) => one !== thing));
            }}
          />
        </BoardProblem>
      </div>
    </div>
  );
}

// On a phone the plan takes the whole screen.
function talkClass(plan: boolean, talk: boolean): string {
  if (!talk) return "hidden";
  return plan ? "contents max-sm:hidden" : "contents";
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

// Dropped while open (by the kobold too), it closes: back to the
// explorations. Sent to be built, it stays and says where its card is.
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
      // Sent, the page stays: the talk says so, with the card's link.
      if (status === "handed-off" && work) toastHandedOff(work, t);
      else void navigate("/explorations");
    }
    was.current = status;
  }, [status, work, navigate, t]);
}

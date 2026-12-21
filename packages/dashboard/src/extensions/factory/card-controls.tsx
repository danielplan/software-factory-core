// Under a building card's status line: Pause, which stops the builder at its
// next safe point and keeps the card's copy and branch; once paused, Resume
// (it carries on from the branch) or Back to To do (in line again). A card
// that waits for a pause to end (a limit) has Carry on now: it tries again
// at once. A card another computer's factory holds also has Build here: it
// is taken over, and this computer's factory builds it next.

import { ArrowDownToLine, Pause, Play, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel, FactoryCard } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";

import { canBuildHere, controlsOf } from "./card-view";

// Only on a card in In progress.
export function CardControls({
  panel,
  builtBy,
  onSent,
}: Readonly<{
  panel: CardPanel;
  // Whose factory holds the card, from the board.
  builtBy: FactoryCard["builtBy"];
  onSent: () => unknown;
}>) {
  const t = useTranslation().t;
  const { number } = panel;
  const controls = controlsOf(panel);
  const takeOver = canBuildHere(panel, builtBy);
  const [pausing, setPausing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The control waiting for the server's answer.
  const [waiting, setWaiting] = useState<string | null>(null);
  const act = (
    what: "pause" | "resume" | "back-to-todo" | "carry-on" | "build-here",
  ) => {
    setProblem(null);
    setWaiting(what === "carry-on" || what === "build-here" ? what : null);
    return post<{ pausing?: boolean } | null>(`/api/work/${what}`, {
      number,
    }).then(
      (answer) => {
        setPausing(what === "pause" && answer?.pausing === true);
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setWaiting(null);
        setProblem(messageOf(error));
      },
    );
  };
  if (controls === "none") return null;
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {takeOver && (
          <BuildHere
            who={builtBy?.who}
            busy={waiting === "build-here"}
            onClick={() => act("build-here")}
          />
        )}
        {controls === "held" && <HeldButtons act={act} />}
        {controls === "paused" && (
          <Button
            size="pill-sm"
            busy={waiting === "carry-on"}
            onClick={() => act("carry-on")}
          >
            {waiting !== "carry-on" && (
              <Play aria-hidden className="size-3.5" />
            )}
            {t("factory.pause.carryOn")}
          </Button>
        )}
        {controls === "running" && (
          <Button
            size="pill-sm"
            variant="outline"
            busy={pausing}
            onClick={() => act("pause")}
          >
            {!pausing && <Pause aria-hidden className="size-3.5" />}
            {pausing ? t("factory.pause.pausing") : t("factory.pause.pause")}
          </Button>
        )}
      </div>
      {problem && <p className="text-xs text-destructive">{problem}</p>}
    </div>
  );
}

// A card the owner paused: carry on from its branch, or put it in line again.
function HeldButtons({
  act,
}: Readonly<{ act: (what: "resume" | "back-to-todo") => unknown }>) {
  const t = useTranslation().t;
  return (
    <>
      <Button size="pill-sm" onClick={() => act("resume")}>
        <Play aria-hidden className="size-3.5" />
        {t("factory.pause.resume")}
      </Button>
      <Button
        size="pill-sm"
        variant="outline"
        onClick={() => act("back-to-todo")}
      >
        <Undo2 aria-hidden className="size-3.5" />
        {t("factory.pause.backToTodo")}
      </Button>
    </>
  );
}

// A card another computer's factory holds: this computer's builds it next.
function BuildHere({
  who,
  busy,
  onClick,
}: Readonly<{
  who: string | undefined;
  busy: boolean;
  onClick: () => unknown;
}>) {
  const t = useTranslation().t;
  return (
    <Button
      size="pill-sm"
      busy={busy}
      title={t("factory.pause.buildHereWhy", { who })}
      onClick={onClick}
    >
      {!busy && <ArrowDownToLine aria-hidden className="size-3.5" />}
      {t("factory.pause.buildHere")}
    </Button>
  );
}

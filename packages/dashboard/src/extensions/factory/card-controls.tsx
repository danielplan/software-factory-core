// Under a building card's status line: Pause, which stops the builder at its
// next safe point and keeps the card's copy and branch; once paused, Resume
// (it carries on from the branch) or Back to To do (in line again).

import { Pause, Play, Undo2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";

import { isHeld } from "./card-view";

// Only on a card in In progress.
export function CardControls({
  panel,
  onSent,
}: Readonly<{ panel: CardPanel; onSent: () => void }>) {
  const t = useTranslation().t;
  const { number } = panel;
  const held = isHeld(panel.said);
  const [pausing, setPausing] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const act = (what: "pause" | "resume" | "back-to-todo") => {
    setProblem(null);
    return post<{ pausing?: boolean } | null>(`/api/work/${what}`, {
      number,
    }).then(
      (answer) => {
        setPausing(what === "pause" && answer?.pausing === true);
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  if (!panel.building) return null;
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {held ? (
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
        ) : (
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

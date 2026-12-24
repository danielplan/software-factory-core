// "How it builds", in the Factory's header: the build line of the installed
// extensions in a large dialog (/build/flow), as a chart with a legend
// (agent, runner, can stop and ask), and what a chosen step is over it: the
// line the builder walks on every card, or one of the team's own lines.

import { ReactFlowProvider } from "@xyflow/react";
import { Bot, Cog, Hand, Info, Workflow } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { useRef, useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { FactoryState } from "@/api/client";
import { useRead } from "@/api/query";
import { runsViewSchema, type TeamLineView } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { RunHistory } from "./run-history";
import { FlowChart } from "./flow-chart";
import { LineChoice } from "./flow-lines";
import { marksOf, narrowed } from "./flow-layout";
import { mergeSwitch } from "./merge-switch";
import { FlowStepPanel } from "./flow-step-panel";

function Legend() {
  const t = useTranslation().t;
  const item = "inline-flex items-center gap-1.5";
  const mark = "grid size-5 place-items-center [&_svg]:size-3";
  return (
    <div className="absolute top-3 right-4 z-10 flex flex-wrap gap-4 rounded-lg bg-card/90 px-2 py-1 text-[11.5px] text-muted-foreground">
      <span className={item}>
        <span className={`${mark} rounded-full bg-wash-foreground text-white`}>
          <Bot aria-hidden />
        </span>
        {t("factory.flow.legend.agent")}
      </span>
      <span className={item}>
        <span
          className={`${mark} rounded-md border border-border bg-ground text-foreground`}
        >
          <Cog aria-hidden />
        </span>
        {t("factory.flow.legend.runner")}
      </span>
      <span className={item}>
        <span
          className={`${mark} rounded-full bg-card text-warning shadow-card`}
        >
          <Hand aria-hidden />
        </span>
        {t("factory.flow.legend.asks")}
      </span>
    </div>
  );
}

type Mode = "line" | "failures" | "card" | "history";

function modeLabel(t: TFunction, mode: Mode, card: number | null): string {
  return mode === "history"
    ? t("factory.history.title")
    : t(`factory.flow.modes.${mode}`, { n: card ?? 0 });
}

// The line alone, where the last runs failed, or one card's run.
function Modes({
  mode,
  card,
  onMode,
}: Readonly<{
  mode: Mode;
  card: number | null;
  onMode: (mode: Mode) => void;
}>) {
  const t = useTranslation().t;
  const modes: Mode[] = card
    ? ["line", "card", "failures", "history"]
    : ["line", "failures", "history"];
  return (
    <div className="flex flex-wrap gap-1">
      {modes.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={mode === one}
          onClick={() => {
            onMode(one);
          }}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[13px] font-medium",
            mode === one
              ? "bg-wash text-wash-foreground"
              : "text-muted-foreground hover:bg-ground",
          )}
        >
          {modeLabel(t, one, card)}
        </button>
      ))}
    </div>
  );
}

function nameIn(state: FactoryState, id: string): string {
  return state.addOns.find((one) => one.id === id)?.name ?? id;
}

function chosenStep(view: ReturnType<typeof narrowed>, chosen: string | null) {
  return [...view.line, ...view.fixers].find((one) => one.id === chosen);
}

function cardNumber(params: URLSearchParams): number | null {
  return Number(params.get("card")) || null;
}

// Whether it merges by itself changes the drawing's last arrows.
const mergesByItself = (state: FactoryState) => mergeSwitch(state)?.on === true;

function FlowLine({ state }: Readonly<{ state: FactoryState }>) {
  const t = useTranslation().t;
  const box = useRef<HTMLDivElement>(null);
  const [chosen, choose] = useState<string | null>(null);
  const [line, pickLine] = useState<TeamLineView | null>(null);
  const card = cardNumber(useSearchParams()[0]);
  const [mode, setMode] = useState<Mode>(card ? "card" : "line");
  const runs = useRead("/api/kobble/factory/runs", runsViewSchema).data;
  const marks = marksOf(mode === "card" ? (runs?.last[card ?? 0] ?? []) : []);
  const view = narrowed(state.flow, line);
  const nameOf = (id: string) => nameIn(state, id);
  const step = chosenStep(view, chosen);
  const auto = mergesByItself(state);
  return (
    <div className="grid gap-3">
      <DialogDescription className="flex items-start gap-2 text-[13px] text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 flex-none" />
        {t("factory.flow.about")}
      </DialogDescription>
      <LineChoice
        view={state.flow}
        chosen={line}
        onChoose={(next) => {
          pickLine(next);
          choose(null);
        }}
      />
      <Modes mode={mode} card={card} onMode={setMode} />
      {mode === "history" ? (
        <RunHistory card={card} />
      ) : (
        <div
          ref={box}
          className="relative overflow-hidden rounded-2xl border border-border-soft bg-card"
          style={{ height: "min(70vh, 640px)" }}
        >
          <Legend />
          <ReactFlowProvider>
            <FlowChart
              view={view}
              auto={auto}
              key={String(auto)}
              names={nameOf}
              shown={{
                chosen,
                marks,
                failures: mode === "failures" ? (runs?.failures ?? {}) : null,
              }}
              onChoose={choose}
              box={() => box.current}
            />
          </ReactFlowProvider>
          {step && (
            <FlowStepPanel
              step={step}
              view={view}
              from={nameOf(step.by)}
              mark={marks[step.id] ?? null}
              card={card}
              onClose={() => {
                choose(null);
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

// The dialog "How it builds" opens (/build/flow); its button sits at the head
// of Building (HowItBuildsButton).
export function HowItBuilds({
  state,
  open,
}: Readonly<{ state: FactoryState; open: boolean }>) {
  const t = useTranslation().t;
  const navigate = useNavigate();
  return (
    <Dialog
      open={open}
      onOpenChange={(still) => {
        if (!still) void navigate("/factory");
      }}
    >
      <DialogContent className="max-h-[92vh] gap-3 overflow-y-auto rounded-[20px] sm:max-w-[min(1280px,94vw)]">
        <DialogTitle className="flex items-center gap-2 text-[17px]">
          <Workflow aria-hidden className="size-[18px]" />
          {t("factory.flow.title")}
        </DialogTitle>
        <FlowLine state={state} />
      </DialogContent>
    </Dialog>
  );
}

// A small labelled button at the head of Building.
export function HowItBuildsButton() {
  const t = useTranslation().t;
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate("/factory/flow");
      }}
      className="inline-flex h-6 items-center gap-1 rounded-md whitespace-nowrap px-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
    >
      <Workflow aria-hidden className="size-3.5" />
      {t("factory.flow.open")}
    </button>
  );
}

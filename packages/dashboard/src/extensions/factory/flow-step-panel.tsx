// What a step of the build line is, over the Flow chart: who does it (an
// agent following a skill, or the runner), which extension adds it (and in
// place of which step), what it does, how long it may take, and where it
// goes when it passes or fails.

import { Bot, Cog, Hand, Puzzle, X } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FlowStep, FlowView } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";

import { AutoMerge } from "./auto-merge";
import { SkillBox, Tools } from "./flow-skill";
import {
  asksOwner,
  asksToMerge,
  outcomesOf,
  type StepMark,
} from "./flow-layout";
import { whenWords } from "./flow-words";
import { MimicFace, MIMIC_NAME } from "./mimic";
import { stepAbout, stepName, TRY_STEP } from "./step-names";

const CHIP =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] [&_svg]:size-3";

function Lines({ title, items }: Readonly<{ title: string; items: string[] }>) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-1.5">
      <h4 className="text-xs font-semibold text-muted-foreground">{title}</h4>
      <ul className="grid gap-1">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-md bg-ground px-2 py-1 text-[12.5px]"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Code({ files }: Readonly<{ files: string[] }>) {
  const t = useTranslation().t;
  if (files.length === 0) return null;
  return (
    <section className="grid gap-1.5">
      <h4 className="text-xs font-semibold text-muted-foreground">
        {t("factory.flow.code")}
      </h4>
      <ul className="grid gap-0.5 font-mono text-[11.5px] break-all text-muted-foreground">
        {files.map((file) => (
          <li key={file}>{file}</li>
        ))}
      </ul>
    </section>
  );
}

// Where the step goes: the next step when it passes, then each failure.
function useOutcomes(step: FlowStep, view: FlowView): string[] {
  const t = useTranslation().t;
  const fixed = view.line.find((one) => one.id === step.fixes?.step);
  const index = view.line.findIndex((one) => one.id === step.id);
  const following = fixed ?? view.line[index + 1];
  const next = following && stepName(following, t);
  // A step another one leads back to, named in the language shown.
  const named = (name: string) => {
    const other = [...view.line, ...view.fixers].find(
      (one) => one.name === name,
    );
    return other ? stepName(other, t) : name;
  };
  return [
    ...(next ? [t("factory.flow.passes", { next })] : []),
    ...step.ends.map((end) =>
      t("factory.flow.endsIn", {
        when: whenWords(end.when, t),
        to: t(`factory.columns.${end.to}`),
      }),
    ),
    ...outcomesOf(step, view).map((out) => {
      const when = whenWords(out.when, t);
      if (out.to === null) return t("factory.flow.asks", { when });
      const said = { when, to: named(out.to), count: out.rounds ?? 1 };
      if (!out.then) return t("factory.flow.goesTo", said);
      const then = t(`factory.columns.${out.then}`);
      return t("factory.flow.goesToThen", { ...said, then });
    }),
  ];
}

// Who does the step: Mimic on the one that tries the card, else an agent or
// the runner.
function Who({ step }: Readonly<{ step: FlowStep }>) {
  const t = useTranslation().t;
  const agent = step.who === "agent";
  const mimic = step.id === TRY_STEP;
  const Icon = agent ? Bot : Cog;
  const role = t(agent ? "factory.flow.agent" : "factory.flow.runner");
  return (
    <span
      className={cn(
        CHIP,
        "font-medium",
        agent
          ? "bg-wash text-wash-foreground"
          : "bg-ground text-muted-foreground",
      )}
    >
      {mimic ? <MimicFace size={14} /> : <Icon aria-hidden />}
      {mimic ? MIMIC_NAME : role}
    </span>
  );
}

function Chips({ step, from }: Readonly<{ step: FlowStep; from: string }>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap gap-1.5">
      <Who step={step} />
      <span className={cn(CHIP, "bg-ground text-muted-foreground")}>
        <Puzzle aria-hidden />
        {step.replaces
          ? t("factory.flow.addedInstead", {
              extension: from,
              step: step.replaces,
            })
          : t("factory.flow.addedBy", { extension: from })}
      </span>
      {asksOwner(step) && (
        <span className={cn(CHIP, "bg-warning/10 text-foreground")}>
          <Hand aria-hidden className="text-warning" />
          {t("factory.flow.canAsk")}
        </span>
      )}
    </div>
  );
}

export function FlowStepPanel({
  step,
  view,
  from,
  mark,
  card,
  onClose,
}: Readonly<{
  step: FlowStep;
  view: FlowView;
  from: string;
  // How it went in the card's run shown.
  mark: StepMark | null;
  card: number | null;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  const outcomes = useOutcomes(step, view);
  return (
    <aside className="absolute top-14 right-3 bottom-3 z-20 grid w-[440px] max-w-[calc(100%-24px)] content-start gap-4 overflow-y-auto rounded-2xl border border-border-soft bg-card p-5 shadow-xl">
      <button
        type="button"
        aria-label={t("factory.flow.close")}
        onClick={onClose}
        className="absolute top-3.5 right-3.5 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-ground"
      >
        <X aria-hidden className="size-4" />
      </button>
      <div className="grid gap-2">
        <h3 className="pr-8 text-base font-semibold">{stepName(step, t)}</h3>
        <Chips step={step} from={from} />
        <p className="text-[13.5px] text-muted-foreground">
          {stepAbout(step, t)}
        </p>
      </div>
      {mark && card && (
        <p
          className={cn(
            "rounded-lg px-3 py-2 text-[12.5px]",
            mark.fails > 0 ? "bg-destructive/10" : "bg-ground",
          )}
        >
          {t(`factory.flow.inRun.${mark.outcome}`, { n: card })}
          {mark.note && `: ${mark.note.split("\n\n", 1)[0] ?? ""}`}
        </p>
      )}
      {step.skill && (
        <SkillBox key={step.id} name={step.skill} page={step.page} />
      )}
      {step.skill && <Tools />}
      {asksToMerge(step) && <AutoMerge />}
      <Lines title={t("factory.flow.outcomes")} items={outcomes} />
      <Lines
        title={t("factory.flow.limit")}
        items={step.limit ? [step.limit] : []}
      />
      <Lines title={t("factory.flow.does")} items={step.does} />
      <Code files={step.code} />
    </aside>
  );
}

// "Try it" under a card's answer in Review: what the copy of the card's
// version is doing (starting, running, why it could not start), and what to
// try as short steps, each with Works and Doesn't work. All steps work: the
// card is ready to merge ("I tried it, it works"). A step that does not work
// asks for a few words and sends the card back to the builder with them.

import {
  CircleCheck,
  ExternalLink,
  FlaskConical,
  LoaderCircle,
  Play,
  RotateCw,
  Send,
  Square,
  X,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel, TryItView } from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";

import type { TryIt } from "./use-try-it";

type Step = CardPanel["steps"][number];
type Verdict = "works" | "fails";

// No steps, and nothing to say: no copy can run here, or the answer's own Try
// it button is the way in and the copy is idle (the section would be a title
// and nothing under it).
function nothingToShow(panel: CardPanel, tryIt: TryIt): boolean {
  if (panel.steps.length > 0) return false;
  const { view } = tryIt;
  if (!view?.canRun) return true;
  return view.state === "idle" && !tryIt.problem && panel.answer !== null;
}

export function TryItSection({
  panel,
  tryIt,
  onSent,
}: Readonly<{ panel: CardPanel; tryIt: TryIt; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const { view } = tryIt;
  if (nothingToShow(panel, tryIt)) return null;
  const state = view?.state ?? "idle";
  return (
    <section
      aria-label={t("tryIt.title")}
      className="grid gap-3 rounded-xl border p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <FlaskConical aria-hidden className="size-4 flex-none" />
          {t("tryIt.title")}
        </h3>
        {view?.canRun && panel.answer === null && state !== "starting" && (
          <Button size="pill" onClick={tryIt.press}>
            {state === "failed" ? (
              <RotateCw aria-hidden />
            ) : (
              <Play aria-hidden />
            )}
            {state === "failed" ? t("tryIt.again") : t("tryIt.button")}
          </Button>
        )}
      </div>
      <Status tryIt={tryIt} />
      <Steps panel={panel} tryIt={tryIt} onSent={onSent} />
    </section>
  );
}

// What the copy is doing, in words: while it starts the step it is on, once
// it runs where, and when it could not start why.
function Status({ tryIt }: Readonly<{ tryIt: TryIt }>) {
  const t = useTranslation().t;
  const { view, problem } = tryIt;
  const shown = problem ?? view?.problem ?? null;
  return (
    <div className="grid gap-2 text-[13px] break-words">
      {view?.state === "starting" && (
        <p role="status" className="flex items-center gap-2">
          <LoaderCircle aria-hidden className="size-4 flex-none animate-spin" />
          {t(`tryIt.step.${view.step ?? "copy"}`)}
        </p>
      )}
      {view?.state === "running" && <Running tryIt={tryIt} view={view} />}
      {shown && (
        <div role="alert" className="grid gap-1 text-destructive">
          {view?.state === "failed" && <strong>{t("tryIt.couldNot")}:</strong>}
          <Markdown text={shown} />
        </div>
      )}
    </div>
  );
}

// The copy runs: its version, how to open it again or stop it, and when it
// stops by itself.
function Running({ tryIt, view }: Readonly<{ tryIt: TryIt; view: TryItView }>) {
  const t = useTranslation().t;
  const where = tryIt.blocked ? "runningOpen" : "running";
  return (
    <div className="grid gap-2">
      <p role="status">
        {t(`tryIt.${where}`, { commit: (view.commit ?? "").slice(0, 7) })}
      </p>
      {view.note && <p className="text-muted-foreground">{view.note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="pill" variant="outline" onClick={tryIt.press}>
          <ExternalLink aria-hidden />
          {t("tryIt.open")}
        </Button>
        <Button size="pill" variant="outline" onClick={tryIt.stop}>
          <Square aria-hidden />
          {t("tryIt.stop")}
        </Button>
      </div>
      {tryIt.blocked && (
        <p className="text-muted-foreground">{t("tryIt.tabBlocked")}</p>
      )}
      <p className="text-muted-foreground">{t("tryIt.until")}</p>
    </div>
  );
}

function Steps({
  panel,
  tryIt,
  onSent,
}: Readonly<{ panel: CardPanel; tryIt: TryIt; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const [verdicts, setVerdicts] = useState<Record<number, Verdict>>({});
  const [problem, setProblem] = useState<string | null>(null);
  if (panel.steps.length === 0) return null;
  const choose = (step: Step, verdict: Verdict) => {
    const next = { ...verdicts, [step.id]: verdict };
    setVerdicts(next);
    tryIt.touch();
    // Every step works: the owner's word that it works, as "I tried it" (a card
    // with an answer; one with no feature check has none to change).
    if (
      panel.steps.every((one) => next[one.id] === "works") &&
      panel.answer !== null &&
      panel.answer.kind !== "ready"
    )
      post("/api/kobble/factory/tried", { number: panel.number }).then(
        () => {
          post("/api/work/refresh").catch(() => undefined);
          onSent();
        },
        (error: unknown) => {
          setProblem(messageOf(error));
        },
      );
  };
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-muted-foreground">
        {t("tryIt.stepsIntro")}
      </p>
      <ol aria-label={t("tryIt.stepsTitle")} className="grid gap-3">
        {panel.steps.map((step, at) => (
          <StepRow
            key={step.id}
            step={step}
            at={at + 1}
            verdict={verdicts[step.id]}
            onChoose={(verdict) => {
              choose(step, verdict);
            }}
            number={panel.number}
            onSent={onSent}
          />
        ))}
      </ol>
      {problem && <p className="text-[13px] text-destructive">{problem}</p>}
    </div>
  );
}

function StepRow({
  step,
  at,
  verdict,
  onChoose,
  number,
  onSent,
}: Readonly<{
  step: Step;
  at: number;
  verdict: Verdict | undefined;
  onChoose: (verdict: Verdict) => void;
  number: number;
  onSent: () => unknown;
}>) {
  const t = useTranslation().t;
  return (
    <li className="grid gap-2 rounded-lg border p-3 text-[13px] break-words">
      <p className="font-medium">
        {at}. {step.what}
      </p>
      <p>
        <span className="font-medium">{t("tryIt.doIt")}: </span>
        {step.doIt}
      </p>
      {step.see && (
        <p>
          <span className="font-medium">{t("tryIt.see")}: </span>
          {step.see}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={verdict === "works" ? "default" : "outline"}
          aria-pressed={verdict === "works"}
          onClick={() => {
            onChoose("works");
          }}
        >
          <CircleCheck aria-hidden />
          {t("tryIt.works")}
        </Button>
        <Button
          size="sm"
          variant={verdict === "fails" ? "default" : "outline"}
          aria-pressed={verdict === "fails"}
          onClick={() => {
            onChoose("fails");
          }}
        >
          <X aria-hidden />
          {t("tryIt.doesNot")}
        </Button>
      </div>
      {verdict === "fails" && (
        <SendBack stepId={step.id} number={number} onSent={onSent} />
      )}
    </li>
  );
}

// A step that does not work: a few words, and the card goes back to the
// builder with the step and the words.
function SendBack({
  stepId,
  number,
  onSent,
}: Readonly<{ stepId: number; number: number; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const send = () => {
    post("/api/kobble/factory/try-it/send-back", {
      number,
      step: stepId,
      words,
    }).then(
      () => {
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="grid gap-2">
      <textarea
        aria-label={t("tryIt.wordsLabel")}
        placeholder={t("tryIt.wordsPlaceholder")}
        value={words}
        onChange={(event) => {
          setWords(event.target.value);
        }}
        rows={2}
        className={FIELD_AREA}
      />
      <div>
        <Button size="pill" disabled={words.trim() === ""} onClick={send}>
          <Send aria-hidden />
          {t("tryIt.sendBack")}
        </Button>
      </div>
      {problem && <p className="text-destructive">{problem}</p>}
    </div>
  );
}

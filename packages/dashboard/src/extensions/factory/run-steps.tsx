// A run's steps in the history: each with how long it took, what it was at
// (an agent's session, a command, a wait), and the time nothing explains.

import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { useNow } from "@/hooks/use-now";
import { useLocale } from "@/i18n/use-t";

import { HaltLog } from "./halt-box";
import type { HistoryRun } from "./run-history-schema";
import {
  afterMs,
  beforeMs,
  GAP_WORTH_SAYING_MS,
  goingOn,
  type HistoryStep,
  partMs,
  tookMs,
  unexplainedMs,
} from "./run-times";
import { stepName } from "./step-names";

export function durationWords(ms: number, t: TFunction): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return t("factory.history.duration.seconds", { seconds });
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t("factory.history.duration.minutes", { minutes });
  return t("factory.history.duration.hours", {
    hours: Math.floor(minutes / 60),
    minutes: minutes % 60,
  });
}

function timeWords(ms: number, going: boolean, t: TFunction): string {
  const time = durationWords(ms, t);
  return going ? t("factory.history.soFar", { time }) : time;
}

export function RunSteps({ run }: Readonly<{ run: HistoryRun }>) {
  const t = useTranslation().t;
  const now = useNow(10_000);
  const after = afterMs(run);
  return (
    <ul className="text-xs">
      {run.steps.map((step, index) => {
        const before = beforeMs(run.steps[index - 1], step);
        return (
          <li key={step.step + "-" + String(index)} className="py-1">
            {before >= GAP_WORTH_SAYING_MS && (
              <p className="pb-2 text-muted-foreground">
                {t("factory.history.between", {
                  time: durationWords(before, t),
                })}
              </p>
            )}
            <Step run={run} step={step} now={now} />
          </li>
        );
      })}
      {after >= GAP_WORTH_SAYING_MS && (
        <li className="py-1 text-muted-foreground">
          {t("factory.history.after", { time: durationWords(after, t) })}
        </li>
      )}
    </ul>
  );
}

function Step({
  run,
  step,
  now,
}: Readonly<{ run: HistoryRun; step: HistoryStep; now: number }>) {
  const t = useTranslation().t;
  const going = goingOn(run, step);
  const took = tookMs(step, going, now);
  const unexplained = unexplainedMs(step, going, now);
  return (
    <>
      <span className="mr-2 font-medium">
        {stepName({ id: step.step, name: step.step }, t)}
      </span>
      {t(`factory.history.outcome.${step.outcome}`)}
      {step.reason && <>, {t(`factory.history.reason.${step.reason}`)}</>}
      {took !== null && (
        <span className="ml-2 text-muted-foreground tabular-nums">
          {timeWords(took, going, t)}
        </span>
      )}
      <ul className="pl-3 text-muted-foreground">
        {step.parts?.map((part, at) => {
          const open = going && !part.ended;
          const ms = partMs(step, part, going, now);
          return (
            <li key={at} className="flex gap-2">
              <span className="min-w-0 break-words">{partWords(part, t)}</span>
              {ms !== null && (
                <span className="flex-none tabular-nums">
                  {timeWords(ms, open, t)}
                </span>
              )}
            </li>
          );
        })}
        {unexplained >= GAP_WORTH_SAYING_MS && (
          <li>
            {t("factory.history.unexplained", {
              time: durationWords(unexplained, t),
            })}
          </li>
        )}
      </ul>
      {run.agentsNoted && noAgent(step) && (
        <p className="text-muted-foreground">{t("factory.history.noAgent")}</p>
      )}
      {step.note && <Reason note={step.note} />}
      {step.stopped && <StoppedLine step={step} stopped={step.stopped} />}
    </>
  );
}

// The steps an agent works in.
const AGENT_STEPS = new Set(["implement", "fix-checks", "check-feature"]);

const noAgent = (step: HistoryStep) =>
  (step.outcome === "stopped" || step.outcome === "failed") &&
  AGENT_STEPS.has(step.step) &&
  !step.parts?.some((part) => part.what === "agent");

// A reason longer than this gets Show details.
const SHORT_REASON = 160;

// Why the step ended: a short reason as it is, a long one by its first lines,
// the whole of it behind Show details.
function Reason({ note }: Readonly<{ note: string }>) {
  const long = note.length > SHORT_REASON || note.includes("\n");
  if (!long)
    return <p className="break-words text-muted-foreground">{note}</p>;
  return (
    <div className="grid min-w-0 grid-cols-1 justify-items-start gap-1.5">
      <p className="line-clamp-2 break-words text-muted-foreground">
        {note.split("\n\n", 1)[0]}
      </p>
      <HaltLog detail={note} wrap />
    </div>
  );
}

// What still ran when the step ended: what it was, how far the step had got,
// and whether work was left uncommitted.
function StoppedLine({
  step,
  stopped,
}: Readonly<{
  step: HistoryStep;
  stopped: NonNullable<HistoryStep["stopped"]>;
}>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const tried = step.parts?.some(
    (one) => one.what === "agent" && one.name === "try",
  );
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const named = (names: string[]) =>
    list.format([...new Set(names)].filter(Boolean));
  const before = stopped.before ?? [];
  const who = tried ? "try" : "build";
  const session = stopped.session
    ? t(`factory.history.stopped.session.${who}`)
    : null;
  const said = [
    session,
    stopped.programs.length > 0
      ? t("factory.history.stopped.programs", {
          programs: named(stopped.programs),
        })
      : null,
    stopped.last
      ? t("factory.history.stopped.last", { line: stopped.last })
      : null,
    stopped.changes ? t("factory.history.stopped.changes") : null,
    before.length > 0
      ? t("factory.history.stopped.before", { programs: named(before) })
      : null,
  ];
  return (
    <p className="break-words text-muted-foreground">
      {said.filter(Boolean).join(" ")}
    </p>
  );
}

function partWords(
  { what, name }: NonNullable<HistoryStep["parts"]>[number],
  t: TFunction,
): string {
  if (what === "agent")
    return t(`factory.history.part.${name === "try" ? "try" : "build"}`);
  if (what === "command")
    return t("factory.history.part.command", { command: name ?? "" });
  return t(`factory.history.part.${what}`);
}

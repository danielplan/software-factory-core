// The stage line of a card in Building: the steps of the line the card runs
// on as small marks (done ticked, the one it is on lit up with its name, the
// ones to come plain; the names of the others on hover and for screen
// readers), then one sentence on what the step does. A card that asks,
// waits for a pause to end, is held or is stuck shows the same line lit
// where it stopped, tinted and with its own icon, and says what happens next.

import type { TFunction } from "i18next";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import type { FactoryCard } from "@/api/schemas/factory";
import { runsViewSchema } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";

import { ICONS, LOOK } from "./status-sign";
import { lineOf, type Mark, type StageNow, stageOf } from "./stage-line";
import { signWords } from "./sign-look";
import { stepDoes, stepName } from "./step-names";
import { useFlow } from "./use-flow";

type Sign = NonNullable<FactoryCard["sign"]>;

const RING: Record<keyof typeof LOOK, string> = {
  blue: "ring-blue/40",
  amber: "ring-warning/50",
  grey: "ring-border",
  red: "ring-type-bug/40",
};

export function StageLine({
  number,
  sign,
  line,
}: Readonly<{
  number: number;
  sign: Sign;
  // The name of the team's line the card runs on; none: the default.
  line: string | null;
}>) {
  const t = useTranslation().t;
  const flow = useFlow();
  // A card that builds says its step in its sign; one that stopped, in its run.
  const runs = useRead(
    sign.state === "building" || flow === null
      ? null
      : "/api/kobble/factory/runs",
    runsViewSchema,
  ).data;
  const stage = flow
    ? stageOf(flow, lineOf(flow, line), sign, runs?.last[number] ?? [])
    : null;
  const words = signWords(sign, t);
  const sentence = sentenceOf(sign, stage?.now ?? null, words.why, t);
  return (
    <section className="grid gap-2 rounded-xl bg-ground px-3.5 py-3">
      {stage && stage.steps.length > 0 && (
        <ol
          aria-label={t("factory.stage.line")}
          className="flex min-w-0 items-center gap-1.5"
        >
          {stage.steps.map((one) => (
            <StepMark
              key={one.id}
              mark={one.mark}
              name={stepName(one, t)}
              sign={sign}
            />
          ))}
        </ol>
      )}
      <p className="text-xs text-muted-foreground">{sentence}</p>
    </section>
  );
}

// What the card is doing, in a sentence: what its step does (and the session
// of a step with several); the state's own words when it is not simply
// building (what it waits for and what happens next), and where a card built
// on another computer is.
function sentenceOf(
  sign: Sign,
  now: StageNow | null,
  why: string,
  t: TFunction,
): string {
  if (sign.state !== "building" || now === null) return why;
  const session = sign.session
    ? t("factory.stage.session", { n: sign.session.n, of: sign.session.of })
    : null;
  return [stepDoes(now, t), session, sign.here ? null : why]
    .filter((part) => part !== null && part !== "")
    .join(" ");
}

function StepMark({
  mark,
  name,
  sign,
}: Readonly<{ mark: Mark; name: string; sign: Sign }>) {
  const t = useTranslation().t;
  if (mark === "current") {
    const tint = signWords(sign, t).tint;
    const Icon = ICONS[sign.state];
    return (
      <li
        aria-current="step"
        title={name}
        className={cn(
          "inline-flex h-[22px] min-w-0 shrink items-center gap-1 rounded-full px-2 text-xs font-medium ring-1",
          LOOK[tint],
          RING[tint],
        )}
      >
        <Icon
          aria-hidden
          strokeWidth={2.2}
          className={cn(
            "size-3.5 flex-none",
            sign.state === "building" && "motion-safe:animate-bob",
          )}
        />
        <span className="truncate">{name}</span>
        <span className="sr-only">{t("factory.stage.now")}</span>
      </li>
    );
  }
  return (
    <li
      title={name}
      className={cn(
        "grid size-4 flex-none place-items-center rounded-full",
        mark === "done" ? "bg-blue text-white" : "bg-card ring-1 ring-border",
      )}
    >
      {mark === "done" && <Check aria-hidden className="size-2.5" />}
      <span className="sr-only">
        {name},{" "}
        {t(mark === "done" ? "factory.stage.done" : "factory.stage.next")}
      </span>
    </li>
  );
}

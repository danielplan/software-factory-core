// The parts of an Expert's point, opened (expert-said.tsx): a labelled
// part, what it is based on as one folded line (opened: the principle's
// words, why it matters here, what happens as numbered steps, its source).

import { ChevronDown, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import type { Point } from "./expert-face";

// A labelled part of the opened point: "Suggestion", "Your reason".
export function Part({
  label,
  children,
}: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <p className="text-[12.5px] text-foreground-2">{children}</p>
    </div>
  );
}

// What the point is based on, as one folded line: "Based on: <rule> ›".
// Opened: the rule's words, why it matters here, and its source. An older
// point without a rule folds only its why.
export function BasedOn({
  rule,
  why,
  point,
}: Readonly<{ rule: Point["rule"]; why: string; point: Point }>) {
  const t = useTranslation().t;
  if (!rule && !why) return null;
  return (
    <Collapsible>
      <CollapsibleTrigger className="group flex w-full items-baseline gap-1.5 text-left text-[12px] text-muted-foreground hover:text-foreground">
        <span className="flex-none font-semibold">
          {rule ? t("expert.ruleLabel") : t("expert.whyLine")}
        </span>
        {rule && (
          <span className="min-w-0 font-medium text-foreground">
            {rule.name}
          </span>
        )}
        <ChevronDown
          aria-hidden
          className="size-3 flex-none translate-y-0.5 transition-transform group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-1.5 pt-1.5 text-[12px] text-muted-foreground">
        {rule && <p>{rule.says}</p>}
        {rule && why && (
          <p>
            <span className="font-semibold">{t("expert.whyHere")}</span>{" "}
            {why}
          </p>
        )}
        {!rule && <p>{why}</p>}
        <Steps point={point} />
        {rule?.link && (
          <a
            href={rule.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 justify-self-start underline-offset-2 hover:text-foreground hover:underline"
          >
            {t("expert.source")}
            <ExternalLink aria-hidden className="size-3" />
          </a>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

// What happens, as a small story: numbered steps from the person's side.
// An older point shows where it was seen instead.
export function Steps({ point }: Readonly<{ point: Point }>) {
  const t = useTranslation().t;
  const steps = point.steps ?? (point.seen ? [point.seen] : []);
  if (steps.length === 0) return null;
  return (
    <div className="grid gap-1">
      <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
        {t("expert.stepsLabel")}
      </span>
      <ol className="grid gap-1">
        {steps.map((step, at) => (
          <li key={step} className="flex gap-2 text-[12.5px] text-foreground-2">
            <span className="flex size-[18px] flex-none items-center justify-center rounded-full bg-[#6d4ad8]/10 text-[10.5px] font-semibold text-[#6d4ad8]">
              {at + 1}
            </span>
            <span className="min-w-0">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

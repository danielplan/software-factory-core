// What shipping does, step by step, folded shut until asked.

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

type Connected = Extract<ReleasesView, { connected: true }>;

export function WhatHappens({ view }: Readonly<{ view: Connected }>) {
  const t = useTranslation().t;
  const { coming, runs, hook } = view;
  const steps = [
    ...(coming.raises
      ? [t("releases.steps.raise", { number: coming.next })]
      : []),
    t("releases.steps.github"),
    ...runs.map((run) => t("releases.steps.run", { name: run.name })),
    ...(hook ? [t("releases.steps.hook")] : []),
  ];
  return (
    <Collapsible className="group grid gap-3">
      <CollapsibleTrigger className="flex w-fit items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground">
        <ChevronRight
          aria-hidden
          className="size-4 flex-none transition-transform group-data-[state=open]:rotate-90"
        />
        {t("releases.whatHappens", { count: steps.length })}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ol className="grid list-decimal gap-1.5 pl-10 text-[13px]">
          {steps.map((step) => (
            <li key={step} className="break-words">
              {step}
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}

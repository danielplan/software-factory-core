// What an opened thing says about itself, by its kind: for a thing Bolt has
// a plan for, the plan as short labelled lines (what happens, why, what
// changes, how we check it); for a thing to explore, who said it (their
// faces) and how many they are.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { FaceOf, SourceIcon } from "@/components/page-bits";

import { peopleOf } from "./thing-groups";

function Line({
  label,
  children,
}: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="flex gap-3 text-[13.5px] leading-[1.45]">
      <dt className="w-[104px] flex-none text-[12.5px] font-medium text-muted-foreground max-sm:w-[84px]">
        {label}
      </dt>
      <dd className="m-0 min-w-0 flex-1 break-words text-[#3a4050]">
        {children}
      </dd>
    </div>
  );
}

// Bolt's plan, a line each; only when there is one.
export function PlanLines({
  plan,
}: Readonly<{ plan: NonNullable<SortGroup["plan"]> }>) {
  const t = useTranslation().t;
  return (
    <dl className="m-0 grid gap-2">
      <Line label={t("signals.sieve.plan.happens")}>{plan.happens}</Line>
      <Line label={t("signals.sieve.plan.why")}>{plan.cause}</Line>
      <Line label={t("signals.sieve.plan.change")}>
        <ul className="m-0 grid list-disc gap-0.5 pl-4">
          {plan.change.map((one) => (
            <li key={one}>{one}</li>
          ))}
        </ul>
      </Line>
      <Line label={t("signals.sieve.plan.check")}>{plan.check}</Line>
    </dl>
  );
}

// The faces of the people who said it, with how many they are.
export function WhoSaid({ signals }: Readonly<{ signals: SignalRow[] }>) {
  const t = useTranslation().t;
  const people = peopleOf(signals);
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex items-center">
        {people.slice(0, 6).map((one, at) => (
          <span
            key={`${one.name ?? one.source}-${String(at)}`}
            title={one.name ?? t(`words.sources.${one.source}`)}
            className="-ml-1.5 flex rounded-full ring-2 ring-panel first:ml-0"
          >
            {one.source === "backlog" ? (
              <SourceIcon source="backlog" size={26} />
            ) : (
              <FaceOf face={one.face} size={26} />
            )}
          </span>
        ))}
      </span>
      <span className="text-[13px] text-muted-foreground">
        {t("signals.sieve.peopleSaid", { count: people.length })}
      </span>
    </div>
  );
}

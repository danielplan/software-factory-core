// Mimic's plan of a run: who goes in and what happens to them, day by day,
// with Send them in, Cancel and a line to change it in words.

import { LoaderCircle, Send } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import type { TestPlan } from "@/api/client";
import { PersonaFace } from "@/components/kobold-face";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MimicHead } from "./mimic-head";
import type { usePlan } from "./use-plan";

type Planning = ReturnType<typeof usePlan>;
type Planned = Extract<Planning["state"], { step: "plan" }>;

export function PlanCard({
  planning,
  state,
}: Readonly<{ planning: Planning; state: Planned }>) {
  const t = useTranslation().t;
  const { plan, busy } = state;
  const [first] = plan.people;
  return (
    <section
      aria-label={t("testing.plan.label")}
      className={cn(CARD, "mt-3 grid gap-5 p-6")}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-[1_1_230px] items-center gap-3">
          <MimicHead size={36} />
          <div className="grid min-w-0 gap-0.5">
            <span className="text-[12.5px] text-muted-foreground">
              {t("testing.plan.label")}
            </span>
            <h2 className="text-[17px] leading-snug font-semibold break-words">
              {plan.title}
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="pill" onClick={planning.cancel}>
            {t("testing.plan.cancel")}
          </Button>
          <Button size="pill" disabled={busy} onClick={planning.send}>
            <Send aria-hidden className="size-[15px]" />
            {plan.people.length > 1 || !first
              ? t("testing.plan.sendAll")
              : t("testing.plan.sendOne", { name: first.name })}
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-4">
        {plan.people.map((person) => (
          <Person key={person.id ?? person.name} person={person} />
        ))}
      </div>
      {plan.question && (
        <p className="text-[13px] text-muted-foreground">
          {t("testing.plan.watches")}
        </p>
      )}
      {state.said && (
        <p role="status" className="text-[13px] text-muted-foreground">
          {t("testing.plan.changed", { said: state.said })}
        </p>
      )}
      {state.problem && (
        <ProblemBox title={t("testing.ask.failed")} text={state.problem} />
      )}
      <Change busy={busy} onChange={planning.change} />
    </section>
  );
}

// "8:10 Looks for gloves" as its time and what happens.
function timeOf(situation: string): [string, string] {
  const [first = "", ...rest] = situation.split(" ");
  return /^\d{1,2}[:.]\d{2},?$/.test(first)
    ? [first.replace(",", ""), rest.join(" ")]
    : ["", situation];
}

function Person({ person }: Readonly<{ person: TestPlan["people"][number] }>) {
  const t = useTranslation().t;
  return (
    <div className="flex min-w-0 gap-3">
      <PersonaFace face={person.face} size={44} />
      <div className="grid min-w-0 content-start gap-1">
        <p className="font-semibold break-words">
          {person.name}
          {!person.id && (
            <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[11.5px] font-medium">
              {t("testing.plan.new")}
            </span>
          )}
        </p>
        <p className="text-[12.5px] break-words text-muted-foreground">
          {person.place}
        </p>
        <ul className="mt-1 grid gap-1 text-[13.5px]">
          {person.days.flatMap((day, at) =>
            day.situations.map((situation, n) => {
              const [time, what] = timeOf(situation);
              return (
                <li key={`${String(at)}-${String(n)}`} className="flex gap-2.5">
                  <span className="w-[66px] flex-none text-[12.5px] leading-5 text-muted-foreground">
                    {[day.title, time].filter(Boolean).join(" ")}
                  </span>
                  <span className="min-w-0 break-words">{what}</span>
                </li>
              );
            }),
          )}
        </ul>
      </div>
    </div>
  );
}

function Change({
  busy,
  onChange,
}: Readonly<{ busy: boolean; onChange: (words: string) => void }>) {
  const t = useTranslation().t;
  const [words, setWords] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!words.trim()) return;
    onChange(words.trim());
    setWords("");
  };
  return (
    <form
      onSubmit={submit}
      className="flex items-center gap-3 rounded-xl border border-border-soft px-3 py-2"
    >
      <MimicHead size={26} />
      <input
        value={words}
        onChange={(event) => {
          setWords(event.target.value);
        }}
        aria-label={t("testing.plan.change")}
        placeholder={t("testing.plan.change")}
        className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
      />
      <button
        type="submit"
        disabled={busy}
        aria-label={t("testing.plan.changeIt")}
        className="grid size-8 flex-none place-items-center rounded-lg text-muted-foreground hover:bg-accent"
      >
        {busy ? (
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
        ) : (
          <Send aria-hidden className="size-4" />
        )}
      </button>
    </form>
  );
}

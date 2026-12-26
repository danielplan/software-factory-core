// The top of the Testing page: the field with Mimic's face and Plan a run,
// then Mimic's plan in the same place (plan-card.tsx).

import { LoaderCircle, Send, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import type { TestPersona } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MimicHead } from "./mimic-head";
import { PlanCard } from "./plan-card";
import type { Ask, usePlan } from "./use-plan";

export function AskBox({
  planning,
  who,
  onNobody,
  none,
  asked,
  inputRef,
}: Readonly<{
  planning: ReturnType<typeof usePlan>;
  // The one persona picked to test with.
  who: TestPersona | null;
  onNobody: () => void;
  // There is no persona yet.
  none: boolean;
  // The question to start with (Test again).
  asked: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
}>) {
  const t = useTranslation().t;
  const { state } = planning;
  if (state.step === "plan")
    return <PlanCard planning={planning} state={state} />;
  if (state.step === "planning")
    return (
      <p
        aria-live="polite"
        className={cn(
          CARD,
          "mt-3 flex flex-wrap items-center gap-3 p-6 text-[13.5px] text-muted-foreground",
        )}
      >
        <MimicHead size={36} />
        <LoaderCircle aria-hidden className="size-4 animate-spin" />
        {t("testing.ask.planning")}
      </p>
    );
  return (
    <section className="mt-3 grid gap-3" aria-label={t("testing.ask.label")}>
      {state.problem && (
        <ProblemBox title={t("testing.ask.failed")} text={state.problem} />
      )}
      <AskForm
        key={asked}
        who={who}
        onNobody={onNobody}
        asked={asked}
        inputRef={inputRef}
        onAsk={planning.ask}
      />
      <p className="px-1 text-[13px] text-muted-foreground">
        {none ? t("testing.ask.hintNone") : t("testing.ask.hint")}
      </p>
    </section>
  );
}

function AskForm({
  who,
  onNobody,
  asked,
  inputRef,
  onAsk,
}: Readonly<{
  who: TestPersona | null;
  onNobody: () => void;
  asked: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAsk: (ask: Ask) => void;
}>) {
  const t = useTranslation().t;
  const [question, setQuestion] = useState(asked);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAsk({ question: question.trim(), persona: who?.id ?? null });
  };
  return (
    <form
      onSubmit={submit}
      className={cn(CARD, "flex flex-wrap items-center gap-3 p-4")}
    >
      <MimicHead size={36} />
      {who && (
        <button
          type="button"
          onClick={onNobody}
          aria-label={t("testing.ask.anyone", { name: who.name })}
          className="inline-flex h-7 max-w-full flex-none items-center gap-1.5 rounded-full bg-accent px-2.5 text-[12.5px]"
        >
          <span className="truncate">{who.name}</span>
          <X aria-hidden className="size-3" />
        </button>
      )}
      <input
        ref={inputRef}
        value={question}
        onChange={(event) => {
          setQuestion(event.target.value);
        }}
        aria-label={t("testing.ask.question")}
        placeholder={t("testing.ask.question")}
        className="h-9 min-w-0 flex-[1_1_200px] bg-transparent text-sm outline-none sm:text-[15px] placeholder:text-muted-foreground"
      />
      <Button type="submit" size="pill" className="ml-auto">
        <Send aria-hidden className="size-[15px]" />
        {t("testing.ask.plan")}
      </Button>
    </form>
  );
}

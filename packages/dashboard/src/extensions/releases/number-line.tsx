// The coming release's number, large: Change turns it into a field, how it
// goes up, and why.

import { useState, type SyntheticEvent } from "react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useAction } from "./actions";
import { bumpOf, problemWith, whyOf } from "./view";
import { bumpText, problemText, reasonText } from "./words";

type Connected = Extract<ReleasesView, { connected: true }>;

export function NumberLine({ view }: Readonly<{ view: Connected }>) {
  const t = useTranslation().t;
  const { coming, last } = view;
  const [typed, setTyped] = useState<string | null>(null);
  const next = coming.next ?? "";
  const bump = bumpOf(next, last);
  const reason = reasonText(whyOf(view), t, next);
  return (
    <div className="grid gap-1.5">
      {typed === null ? (
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <span className="text-[32px] leading-tight font-semibold tracking-tight tabular-nums">
            {next}
          </span>
          <button
            type="button"
            className="text-xs font-medium underline-offset-4 hover:underline"
            onClick={() => {
              setTyped(next);
            }}
          >
            {t("releases.change")}
          </button>
          {bump && bump !== "first" && (
            <span className="self-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
              {bumpText(bump, t)}
            </span>
          )}
        </div>
      ) : (
        <NumberForm
          view={view}
          typed={typed}
          onType={setTyped}
          onDone={() => {
            setTyped(null);
          }}
        />
      )}
      {reason && <p className="text-[13px] text-muted-foreground">{reason}</p>}
    </div>
  );
}

function NumberForm({
  view,
  typed,
  onType,
  onDone,
}: Readonly<{
  view: Connected;
  typed: string;
  onType: (typed: string) => void;
  onDone: () => void;
}>) {
  const t = useTranslation().t;
  const { last, coming } = view;
  const action = useAction();
  const problem = problemWith(typed, last, coming.declared);
  const use = (event: SyntheticEvent) => {
    event.preventDefault();
    if (problem === null)
      action.ask("/api/releases/number", { number: typed.trim() }, onDone);
  };
  return (
    <form className="grid gap-1.5" onSubmit={use}>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={typed}
          aria-label={t("releases.numberLabel")}
          aria-invalid={problem !== null}
          className="h-10 w-32 text-[18px] font-semibold tabular-nums"
          autoFocus
          onChange={(event) => {
            onType(event.target.value);
          }}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={action.working || problem !== null}
        >
          {t("releases.useIt")}
        </Button>
      </div>
      {(problem !== null || action.said !== null) && (
        <p role="alert" className="text-xs text-destructive">
          {problem === null
            ? action.said
            : problemText(problem, last, coming.declared, t)}
        </p>
      )}
    </form>
  );
}

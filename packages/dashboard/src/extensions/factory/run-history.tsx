import { ChevronLeft, ChevronRight, ListFilter } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import { Button } from "@/components/ui/button";

import {
  type HistoryRun,
  type HistorySummary,
  historySchema,
  reasonSchema,
} from "./run-history-schema";

const PAGE_SIZE = 25;
const field = "rounded-md border border-border bg-card px-2 py-1 text-[13px]";
const dateOf = (value: string) => new Date(value).toLocaleString();

export function RunHistory({ card }: Readonly<{ card: number | null }>) {
  const t = useTranslation().t;
  const [offset, setOffset] = useState(0);
  const [chosen, choose] = useState(
    () => new URLSearchParams(card ? { card: String(card) } : {}),
  );
  const query = new URLSearchParams(chosen);
  query.set("offset", String(offset));
  query.set("limit", String(PAGE_SIZE));
  const { data, problem } = useRead(
    "/api/kobble/factory/history?" + query.toString(),
    historySchema,
  );
  const filter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value.trim())
        next.set(name, value.trim());
    }
    choose(next);
    setOffset(0);
  };
  return (
    <section className="grid max-h-[64vh] gap-3 overflow-auto px-1 pb-1">
      <HistoryFilters
        key={chosen.toString()}
        chosen={chosen}
        onSubmit={filter}
      />
      {problem && <p className="text-sm text-destructive">{problem}</p>}
      {data && (
        <>
          <ReasonSummary
            rows={data.reasons}
            onPick={(reason) => {
              const next = new URLSearchParams(chosen);
              next.set("reason", reason);
              choose(next);
              setOffset(0);
            }}
          />
          {data.count === 0 && (
            <p className="text-sm text-muted-foreground">
              {t("factory.history.empty")}
            </p>
          )}
          {data.runs.map((run) => (
            <RunEntry key={run.id} run={run} />
          ))}
          <div className="flex justify-end gap-2">
            {offset > 0 && (
              <Button
                size="pill-sm"
                onClick={() => {
                  setOffset(offset - PAGE_SIZE);
                }}
              >
                <ChevronLeft aria-hidden className="size-3.5" />
                {t("factory.history.newer")}
              </Button>
            )}
            {offset + PAGE_SIZE < data.count && (
              <Button
                size="pill-sm"
                onClick={() => {
                  setOffset(offset + PAGE_SIZE);
                }}
              >
                <ChevronRight aria-hidden className="size-3.5" />
                {t("factory.history.older")}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

const FILTER_FIELDS = [
  { name: "card", type: "number" },
  { name: "step", type: "text" },
  { name: "since", type: "date" },
  { name: "until", type: "date" },
] as const;

function HistoryFilters({
  chosen,
  onSubmit,
}: Readonly<{
  chosen: URLSearchParams;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}>) {
  const t = useTranslation().t;
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={onSubmit}>
      {FILTER_FIELDS.map(({ name, type }) => (
        <label key={name} className="grid gap-1 text-xs">
          {t(`factory.history.${name}`)}
          <input
            className={field}
            name={name}
            type={type}
            min={name === "card" ? 1 : undefined}
            defaultValue={chosen.get(name) ?? ""}
          />
        </label>
      ))}
      <label className="grid gap-1 text-xs">
        {t("factory.history.reasonLabel")}
        <select
          className={field}
          name="reason"
          defaultValue={chosen.get("reason") ?? ""}
        >
          <option value="">{t("factory.history.all")}</option>
          {reasonSchema.options.map((reason) => (
            <option key={reason} value={reason}>
              {t(`factory.history.reason.${reason}`)}
            </option>
          ))}
        </select>
      </label>
      <Button size="pill-sm" type="submit">
        <ListFilter aria-hidden className="size-3.5" />
        {t("factory.history.apply")}
      </Button>
    </form>
  );
}

function RunEntry({ run }: Readonly<{ run: HistoryRun }>) {
  const t = useTranslation().t;
  return (
    <article
      className="grid gap-1 rounded-lg border border-border px-3 py-2 text-sm"
      id={"run-" + run.id}
    >
      <p className="flex flex-wrap gap-x-3 font-medium">
        <span>#{run.card}</span>
        <span>{t("factory.history.attempt", { n: run.attempt })}</span>
        <span className="font-normal text-muted-foreground">
          {dateOf(run.started)}
        </span>
        {run.worker && (
          <span className="font-normal text-muted-foreground">
            {run.worker}
          </span>
        )}
      </p>
      {run.retryOf && (
        <p className="text-xs text-muted-foreground">
          {run.waitedFor &&
            t("factory.history.waited", {
              reason: t(`factory.history.reason.${run.waitedFor}`),
            }) + " "}
          {t(
            `factory.history.proceeded.${run.proceededBy ?? "automatic-retry"}`,
          )}{" "}
          <a className="underline" href={"#run-" + run.retryOf}>
            {t("factory.history.earlier")}
          </a>
        </p>
      )}
      {run.responded && (
        <p className="text-xs text-muted-foreground">
          {t(`factory.history.response.${run.responded.kind}`, {
            at: dateOf(run.responded.at),
          })}
        </p>
      )}
      {run.recovered.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t("factory.history.recovered", { steps: run.recovered.join(", ") })}
        </p>
      )}
      <ul className="text-xs">
        {run.steps.map((step, index) => (
          <li key={step.step + "-" + String(index)} className="py-1">
            <span className="mr-2 font-medium">{step.step}</span>
            {t(`factory.history.outcome.${step.outcome}`)}
            {step.reason && (
              <>, {t(`factory.history.reason.${step.reason}`)}</>
            )}
            {step.note && (
              <p className="break-words text-muted-foreground">{step.note}</p>
            )}
          </li>
        ))}
      </ul>
    </article>
  );
}

function ReasonSummary({
  rows,
  onPick,
}: Readonly<{
  rows: HistorySummary[];
  onPick: (reason: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <ul className="flex flex-wrap gap-2 text-xs">
      {rows.map((row) => (
        <li key={row.reason}>
          <button
            type="button"
            className="rounded-md bg-wash px-2 py-1 hover:underline"
            onClick={() => {
              onPick(row.reason);
            }}
          >
            {t("factory.history.summary", {
              reason: t(`factory.history.reason.${row.reason}`),
              runs: t("factory.history.runs", { count: row.runs }),
              cards: t("factory.history.cards", { count: row.cards }),
            })}
          </button>
        </li>
      ))}
    </ul>
  );
}

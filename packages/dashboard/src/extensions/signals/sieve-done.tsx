// Sieve's line over the things, and Done under them, as the agreed sketch
// (v8) draws them: after going through new ones, Sieve says where it put
// them; Done is a row per thing, the last first, with its kind's icon, its
// title and where it went.

import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import type { SortDone, SortGroup } from "@/api/schemas/signals";

import { Icon } from "./sieve-bits";

// Sieve's line: what it found, or, after going through new ones, where it
// put them.
export function SieveSaid({
  groups,
  signals,
}: Readonly<{ groups: SortGroup[]; signals: number }>) {
  const t = useTranslation().t;
  const touched = groups.filter((one) => one.fresh.length > 0);
  if (touched.length === 0)
    return (
      <>
        {t("signals.sieve.found", {
          things: t("signals.sieve.things", { count: groups.length }),
          signals: t("signals.sieve.signals", { count: signals }),
        })}
        {groups.some((one) => one.kind === "handoff" && one.card === null) &&
          ` ${t("signals.sieve.withPlans")}`}
      </>
    );
  const added = touched.reduce((all, one) => all + one.fresh.length, 0);
  const made = touched.filter((one) => one.fresh.length === one.signals.length);
  const joined = touched.filter((one) => !made.includes(one));
  const inNew = made.reduce((all, one) => all + one.fresh.length, 0);
  return (
    <>
      {t("signals.sieve.added", { count: added })}{" "}
      {joined.map((one, index) => (
        <span key={one.id}>
          {index > 0 && ", "}
          {t("signals.sieve.addedInto", { count: one.fresh.length })}{" "}
          <i>{one.title}</i>
        </span>
      ))}
      {joined.length > 0 && inNew > 0 && ", "}
      {inNew > 0 && t("signals.sieve.addedNew", { count: inNew })}.
    </>
  );
}

const DONE_ICON: Record<SortDone["did"], "handoff" | "explore" | "dismiss"> = {
  card: "handoff",
  added: "handoff",
  moved: "handoff",
  exploration: "explore",
  dismissed: "dismiss",
};

const DONE_COLOUR: Record<SortDone["did"], string> = {
  card: "text-[#0f8f80]",
  added: "text-[#0f8f80]",
  moved: "text-[#0f8f80]",
  exploration: "text-merged",
  dismissed: "text-faint",
};

// Where a done thing went, as a link (dismissed: no link).
function DoneWhere({ one }: Readonly<{ one: SortDone }>) {
  const t = useTranslation().t;
  const id = one.id ?? "";
  if (one.did === "dismissed")
    return (
      <span className="text-[13px] text-faint">
        {t("signals.sieve.dismissed")}
      </span>
    );
  const to =
    one.did === "exploration" ? `/explore/${encodeURIComponent(id)}` : "/build";
  return (
    <Link
      to={to}
      className="text-[13px] whitespace-nowrap text-blue no-underline hover:underline"
    >
      {one.did === "card" && one.column
        ? t("signals.sieve.doneAt.cardIn", { id, column: one.column })
        : t(`signals.sieve.doneAt.${one.did}`, { id })}
    </Link>
  );
}

export function DoneList({ done }: Readonly<{ done: SortDone[] }>) {
  const t = useTranslation().t;
  if (done.length === 0) return null;
  return (
    <>
      <h2 className="mt-7 mb-2 text-[13px] font-semibold text-label">
        {t("signals.sieve.done")}
      </h2>
      <div className="divide-y divide-line-soft overflow-hidden rounded-[16px] border border-border bg-panel">
        {done
          .map((one, index) => ({ one, index }))
          .reverse()
          .map(({ one, index }) => (
            <div
              key={`${one.did}-${one.id ?? ""}-${String(index)}`}
              className="flex animate-thing-in items-center gap-2.5 px-[18px] py-[11px] text-[13.5px]"
            >
              <span className={DONE_COLOUR[one.did]}>
                <Icon name={DONE_ICON[one.did]} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[#3a4050]">
                {one.title}
              </span>
              <DoneWhere one={one} />
            </div>
          ))}
      </div>
    </>
  );
}

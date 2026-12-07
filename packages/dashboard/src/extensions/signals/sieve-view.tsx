// Signals with Sieve, as the agreed sketch draws it: the new signals as a
// plain list, with Sieve offering to go through them; once it has, what it
// made of them (sieve-things.tsx), with Show as a plain list to go back.
// Sieve goes through them only when someone presses Go through them; it
// goes through them again only when there are new signals it has not seen.

import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalsView } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";

import { PlainList } from "./sieve-list";
import { Things } from "./sieve-things";

// Whether what Sieve made of them is there to show: gone through, nothing
// new since, and something to show.
const hasThings = (sorting: SignalsView["sorting"]) =>
  sorting.at !== null &&
  !sorting.sorting &&
  sorting.unsorted === 0 &&
  (sorting.groups.length > 0 || sorting.done.length > 0);

export function SieveView({
  data,
  now,
  right,
  above,
  below,
  onSaid,
}: Readonly<{
  data: SignalsView;
  now: Date;
  // The live app's sync line, when there is one.
  right?: ReactNode;
  // What else the page offers above the list (the feedback board's filter).
  above?: ReactNode;
  // What the page says under it (before launch: test more personas).
  below?: ReactNode;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const [plain, setPlain] = useState(false);
  const { sorting } = data;
  const sorted = !plain && hasThings(sorting);
  const go = () => {
    setPlain(false);
    if (hasThings(sorting)) return;
    post("/api/kobble/signals/sort", {}).catch((error: unknown) => {
      onSaid(messageOf(error));
    });
  };
  const left = sorted
    ? sorting.groups.reduce((all, one) => all + one.signals.length, 0)
    : data.signals.length;
  return (
    <div className="mx-auto w-full max-w-[712px]">
      <header className="mb-[18px] flex flex-wrap items-baseline gap-2.5">
        <h1 className="m-0 text-[22px] font-semibold tracking-[-0.01em]">
          {t("shell.pages.signals")}
        </h1>
        <span className="text-[14px] text-muted-foreground">
          {t("signals.sieve.count", { count: left })}
        </span>
        <span className="ml-auto flex items-baseline gap-2.5">
          {right}
          {sorted && (
            <button
              type="button"
              onClick={() => {
                setPlain(true);
              }}
              className="text-[13px] text-muted-foreground hover:text-foreground"
            >
              {t("signals.sieve.plainList")}
            </button>
          )}
        </span>
      </header>
      {sorting.problem && (
        <ProblemBox title={t("signals.sieve.failed")} text={sorting.problem} />
      )}
      {above}
      {sorted ? (
        <Things
          sorting={sorting}
          byId={new Map(data.signals.map((one) => [one.id, one]))}
          onSaid={onSaid}
        />
      ) : (
        <PlainList
          signals={data.signals}
          reading={sorting.sorting}
          now={now}
          onGo={go}
        />
      )}
      {below}
    </div>
  );
}

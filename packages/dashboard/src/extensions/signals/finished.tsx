// "Handed off and finished", folded at the end: each ticket with where it went
// (a dismissed one can be put back, and one
// that went by itself in the past taken back), and the signals Sieve put away, each
// with why and a way back.

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import type { SortDone, SortingView } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import type { Arrange } from "./use-arrange";

const LINK =
  "cursor-pointer rounded-md px-1.5 py-0.5 text-[12.5px] font-medium text-blue hover:bg-wash";

// Where a done one went, as a link (dismissed: no link).
function DoneWhere({ one }: Readonly<{ one: SortDone }>) {
  const t = useTranslation().t;
  const id = one.id ?? "";
  if (one.did === "dismissed")
    return (
      <span className="text-muted-foreground">
        {t("signals.sieve.dismissed")}
      </span>
    );
  const to =
    one.did === "exploration"
      ? `/explorations/${encodeURIComponent(id)}`
      : "/factory";
  return (
    <Link
      to={to}
      className="whitespace-nowrap text-blue no-underline hover:underline"
    >
      {one.did === "card" && one.column
        ? t("signals.sieve.doneAt.cardIn", { id, column: one.column })
        : t(`signals.sieve.doneAt.${one.did}`, { id })}
    </Link>
  );
}

function DoneRow({
  one,
  arrange,
}: Readonly<{ one: SortDone; arrange: Arrange }>) {
  const t = useTranslation().t;
  return (
    <li className="flex flex-wrap items-center gap-x-3 py-1.5">
      <span className="min-w-0 flex-1 break-words">{one.title}</span>
      <DoneWhere one={one} />
      {one.auto && one.at && (
        <button
          type="button"
          className={LINK}
          onClick={() => {
            void arrange.takeBack(one.at ?? "");
          }}
        >
          {t("signals.sieve.takeBack")}
        </button>
      )}
      {one.back && one.at && (
        <button
          type="button"
          className={LINK}
          onClick={() => {
            void arrange.putBack(one.at ?? "");
          }}
        >
          {t("signals.sieve.putBack")}
        </button>
      )}
    </li>
  );
}

export function Finished({
  sorting,
  arrange,
}: Readonly<{ sorting: SortingView; arrange: Arrange }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const { done, putAway } = sorting;
  const count = done.length + putAway.length;
  if (count === 0) return null;
  return (
    <section className="mt-6 border-t border-border">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className="flex w-full cursor-pointer items-center gap-2 py-2 text-left text-[13.5px] text-muted-foreground"
      >
        <span className="flex-1 font-medium">
          {t("signals.sieve.finished")}
        </span>
        <span>{count}</span>
        <ChevronDown
          aria-hidden
          className={cn("size-4", !open && "-rotate-90")}
        />
      </button>
      {open && (
        <ul className="m-0 list-none p-0 text-[13.5px]">
          {[...done].reverse().map((one, at) => (
            <DoneRow
              key={`${one.did}-${one.id ?? ""}-${String(at)}`}
              one={one}
              arrange={arrange}
            />
          ))}
          {putAway.map((one) => (
            <li
              key={one.id}
              className="flex flex-wrap items-center gap-x-3 py-1.5"
            >
              <span className="min-w-0 flex-1 break-words">
                {one.text}
                <span className="block text-[12.5px] text-muted-foreground">
                  {one.why}
                </span>
              </span>
              <span className="text-muted-foreground">
                {t("signals.sieve.putAwayMark")}
              </span>
              <button
                type="button"
                className={LINK}
                onClick={() => {
                  void arrange.move(one.id, null);
                }}
              >
                {t("signals.sieve.putBack")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

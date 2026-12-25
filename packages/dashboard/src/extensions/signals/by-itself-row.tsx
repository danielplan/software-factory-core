// "3 clear bugs went to the factory", to open: each with what it breaks,
// where that was agreed, and Take back.

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import type { SortingView } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import type { Arrange } from "./use-arrange";

export function ByItselfRow({
  done,
  arrange,
}: Readonly<{ done: SortingView["done"]; arrange: Arrange }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const gone = done.filter((one) => one.auto && one.at);
  if (gone.length === 0) return null;
  return (
    <section className="mb-3 overflow-hidden rounded-[16px] border border-border bg-panel">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
        }}
        className="flex w-full cursor-pointer items-center gap-2 px-4 py-3 text-left text-[14px]"
      >
        <span className="flex-1 font-medium">
          {t("signals.sieve.byItself.title", { count: gone.length })}
        </span>
        <ChevronDown
          aria-hidden
          className={cn("size-4 text-muted-foreground", !open && "-rotate-90")}
        />
      </button>
      {open && (
        <ul className="m-0 list-none border-t border-line-soft p-0">
          {gone.map((one) => (
            <li
              key={one.at}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-soft px-4 py-2.5 text-[13.5px] last:border-b-0"
            >
              <span className="min-w-0 flex-1 basis-52 break-words">
                {one.title}
                <span className="block text-[12.5px] text-muted-foreground">
                  {t("signals.sieve.byItself.agreed", { place: one.auto })}
                </span>
              </span>
              <Link
                to="/factory"
                className="whitespace-nowrap text-blue no-underline hover:underline"
              >
                {one.id}
              </Link>
              <button
                type="button"
                className="cursor-pointer rounded-md px-1.5 py-0.5 text-[12.5px] font-medium text-blue hover:bg-wash"
                onClick={() => {
                  void arrange.takeBack(one.at ?? "");
                }}
              >
                {t("signals.sieve.byItself.takeBack")}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

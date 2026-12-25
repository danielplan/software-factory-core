// How much of a card in Review was proven, as one small sign: "2 of 9 not
// proven" (amber) or "All 7 proven" (green). A page that ticks nothing shows
// none.

import { CircleCheck, CircleQuestionMark } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

export type Proven = NonNullable<FactoryCard["proven"]>;

export function ProvenSign({
  proven,
  className,
}: Readonly<{ proven: Proven; className?: string }>) {
  const t = useTranslation().t;
  const open = proven.open.length;
  const Icon = open > 0 ? CircleQuestionMark : CircleCheck;
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit items-center gap-1 rounded-md px-1.5 text-xs font-medium",
        open > 0
          ? "bg-warning/15 text-[#9a6412]"
          : "bg-success/12 text-solved-foreground",
        className,
      )}
    >
      <Icon aria-hidden className="size-3" />
      {open > 0
        ? t("factory.review.notProven", { count: open, of: proven.total })
        : t("factory.review.allProven", { count: proven.total })}
    </span>
  );
}

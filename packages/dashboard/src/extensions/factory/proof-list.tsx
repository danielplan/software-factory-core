// What a card in Review proves, folded under what was not seen (not-seen.tsx):
// the one sentence the feature check opened its report with, then each promise
// of the card with its verdict, why and its screenshots.

import { CircleCheck, CircleQuestionMark, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { CardPanel } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import { proofSummary } from "./proof-view";

export function ProofList({ panel }: Readonly<{ panel: CardPanel }>) {
  const { t, i18n } = useTranslation();
  const summary = proofSummary(panel.proof);
  if (!summary || !panel.proof) return null;
  return (
    <details
      aria-label={t("factory.proof.title")}
      className="group grid gap-3 rounded-xl border p-4"
    >
      <summary className="flex cursor-pointer list-none items-start gap-2 font-semibold">
        <ChevronRight
          aria-hidden
          className="mt-0.5 size-4 flex-none transition-transform group-open:rotate-90"
        />
        <span className="grid flex-1 gap-0.5">
          <span>{t("factory.proof.title")}</span>
          <span className="text-[13px] font-medium text-muted-foreground">
            {summary.notProven.length === 0
              ? t("factory.proof.all", { count: summary.count })
              : t("factory.proof.some", {
                  count: summary.notProven.length,
                  which: new Intl.ListFormat(i18n.language, {
                    type: "conjunction",
                  }).format(summary.notProven.map(String)),
                })}
          </span>
        </span>
      </summary>
      <ol className="mt-3 grid gap-3">
        {panel.proof.promises.map((one, at) => (
          <PromiseRow key={`${String(at)}-${one.promise}`} one={one} />
        ))}
      </ol>
    </details>
  );
}

function PromiseRow({
  one,
}: Readonly<{ one: NonNullable<CardPanel["proof"]>["promises"][number] }>) {
  const t = useTranslation().t;
  const proven = one.verdict === "proven";
  const Icon = proven ? CircleCheck : CircleQuestionMark;
  return (
    <li className="grid gap-1.5 text-[13px]">
      <p className="flex items-start gap-2">
        <Icon
          aria-hidden
          className={cn(
            "mt-0.5 size-4 flex-none",
            proven ? "text-success" : "text-warning",
          )}
        />
        <span className="flex-1">{one.promise}</span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            proven
              ? "bg-wash text-wash-foreground"
              : "bg-warning/15 text-[#9a6412]",
          )}
        >
          {proven ? t("factory.proof.proven") : t("factory.proof.notProven")}
        </span>
      </p>
      {one.why && <p className="pl-6 text-muted-foreground">{one.why}</p>}
      {one.screenshots.length > 0 && (
        <div className="flex flex-wrap gap-2 pl-6">
          {one.screenshots.map((shot) => (
            <a
              key={shot.url}
              href={shot.url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-md border"
            >
              <img
                src={shot.url}
                alt={
                  shot.name
                    ? t("factory.proof.screenshot", { name: shot.name })
                    : t("factory.proof.screenshotPlain")
                }
                loading="lazy"
                className="h-24 w-auto"
              />
            </a>
          ))}
        </div>
      )}
    </li>
  );
}

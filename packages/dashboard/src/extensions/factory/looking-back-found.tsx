// On a card's panel: what looking back found while it was built, each with a
// link to where it went. Nothing found: nothing shown.

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useRead } from "@/api/query";
import { lookingBackSchema } from "@/api/schemas/looking-back";
import { signalPath } from "@/lib/routes";

const ROW =
  "flex items-start gap-3 rounded-lg border border-border-soft px-3 py-2.5";

export function LookingBackFound({ number }: Readonly<{ number: number }>) {
  const t = useTranslation().t;
  const { data } = useRead(
    `/api/kobble/looking-back?card=${String(number)}`,
    lookingBackSchema,
  );
  const findings = data?.findings ?? [];
  if (findings.length === 0) return null;
  return (
    <section
      aria-label={t("lookingBack.title")}
      className="grid gap-2 border-t border-border-soft pt-4"
    >
      <h3 className="text-[13px] font-semibold">{t("lookingBack.title")}</h3>
      <p className="text-[13px] text-muted-foreground">
        {t("lookingBack.found", { count: findings.length })}
      </p>
      {findings.map((finding) => {
        const inside = (
          <>
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="font-medium break-words">{finding.title}</span>
              <span className="text-[12.5px] break-words text-muted-foreground">
                {finding.what}
              </span>
              {finding.sent && (
                <span className="text-[12.5px] text-blue">
                  {finding.sent.to === "signals"
                    ? t("lookingBack.signal", { id: finding.sent.ref })
                    : t("lookingBack.kobble", { id: finding.sent.ref })}
                </span>
              )}
            </span>
            {finding.sent && (
              <ChevronRight
                aria-hidden
                className="mt-1 size-4 flex-none text-muted-foreground"
              />
            )}
          </>
        );
        if (finding.sent?.to === "signals")
          return (
            <Link
              key={finding.id}
              to={signalPath(finding.sent.ref)}
              className={`${ROW} hover:bg-surface`}
            >
              {inside}
            </Link>
          );
        if (finding.sent?.url)
          return (
            <a
              key={finding.id}
              href={finding.sent.url}
              target="_blank"
              rel="noreferrer"
              className={`${ROW} hover:bg-surface`}
            >
              {inside}
            </a>
          );
        return (
          <div key={finding.id} className={ROW}>
            {inside}
          </div>
        );
      })}
    </section>
  );
}

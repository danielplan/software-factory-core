// The card's pull request (none: nothing): a link to it with its state, the
// last row of the card.

import type { TFunction } from "i18next";
import { GitPullRequest } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { CardPanel as Panel } from "@/api/schemas/factory";

export function PullRequest({ panel }: Readonly<{ panel: Panel }>) {
  const t = useTranslation().t;
  const pr = panel.pullRequest;
  if (!pr) return null;
  return (
    <a
      href={pr.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-xl px-4 py-3 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(20_24_36/0.3)]"
    >
      <GitPullRequest className="size-5 text-primary" aria-hidden />
      <span className="flex-1 font-semibold">
        {t("factory.panel.pullRequest")}
      </span>
      <span className="rounded-full bg-wash px-2.5 py-0.5 text-xs font-medium text-wash-foreground">
        {prStateOf(pr, t)}
      </span>
    </a>
  );
}

function prStateOf(
  pr: NonNullable<Panel["pullRequest"]>,
  m: TFunction,
): string {
  if (pr.state === "MERGED") return m("factory.panel.merged");
  if (pr.state !== "OPEN") return m("factory.panel.closed");
  return pr.draft ? m("factory.panel.draft") : m("factory.panel.open");
}

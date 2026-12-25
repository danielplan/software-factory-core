import type { TFunction } from "i18next";
import { GitMerge, GitPullRequest } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { CardPanel as Panel } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";

import { useMerge } from "./use-merge";

// The card's pull request (none: nothing), a link to it; where Kobble merges itself (the code on
// this computer), with Merge beside it. A card with an answer has its Merge
// in the answer on top (review-answer.tsx), so only the link is here.
export function PullRequest({
  panel,
  merging,
  onMerged,
}: Readonly<{ panel: Panel; merging: boolean; onMerged: () => unknown }>) {
  const t = useTranslation().t;
  const merge = useMerge(
    panel.number,
    panel.notSeen.map((one) =>
      one.why ? `${one.what}: ${one.why}` : one.what,
    ),
    onMerged,
  );
  const pr = panel.pullRequest;
  if (!pr) return null;
  const state = prStateOf(pr, t);
  return (
    <section className="grid gap-2">
      <div className="flex items-center gap-2">
        <a
          href={pr.url}
          target="_blank"
          rel="noreferrer"
          className="flex flex-1 items-center gap-3 rounded-xl px-4 py-3 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(20_24_36/0.3)]"
        >
          <GitPullRequest className="size-5 text-primary" aria-hidden />
          <span className="flex-1 font-semibold">
            {t("factory.panel.pullRequest")}
          </span>
          <span className="rounded-full bg-wash px-2.5 py-0.5 text-xs font-medium text-wash-foreground">
            {state}
          </span>
        </a>
        {pr.canMerge && panel.answer === null && !merging && (
          <Button size="pill" busy={merge.busy} onClick={merge.press}>
            <GitMerge aria-hidden />
            {t(merge.busy ? "factory.panel.merging" : "factory.panel.merge")}
          </Button>
        )}
      </div>
      {panel.answer === null && merge.ask}
      {panel.answer === null && merge.problem && (
        <p className="text-[13px] text-destructive">{merge.problem}</p>
      )}
    </section>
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

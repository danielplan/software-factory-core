import type { TFunction } from "i18next";
import { GitMerge, GitPullRequest } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel as Panel } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";

// The card's pull request (none: nothing), a link to it; where Kobble merges itself (the code on
// this computer), with Merge beside it.
export function PullRequest({
  panel,
  onMerged,
}: Readonly<{ panel: Panel; onMerged: () => void }>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  const pr = panel.pullRequest;
  if (!pr) return null;
  const { number } = panel;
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
        {pr.canMerge && (
          <Button
            size="pill"
            onClick={() =>
              post("/api/kobble/factory/merge", { number }).then(
                () => {
                  setProblem(null);
                  onMerged();
                },
                (error: unknown) => {
                  setProblem(messageOf(error));
                },
              )
            }
          >
            <GitMerge aria-hidden />
            {t("factory.panel.merge")}
          </Button>
        )}
      </div>
      {problem && <p className="text-[13px] text-destructive">{problem}</p>}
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

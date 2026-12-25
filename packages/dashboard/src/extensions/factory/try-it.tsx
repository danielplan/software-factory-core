// "Try it" on a card in Review: what the copy of the card's version is doing
// (starting, running, why it could not start), under its button
// (review-box.tsx).

import { ExternalLink, LoaderCircle, Square } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { TryItView } from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";

import type { TryIt } from "./use-try-it";

// What the copy is doing, in words: while it starts the step it is on, once
// it runs where, and when it could not start why.
export function TryItStatus({ tryIt }: Readonly<{ tryIt: TryIt }>) {
  const { view, problem } = tryIt;
  const shown = problem ?? view?.problem ?? null;
  if (!shown && (view?.state ?? "idle") === "idle") return null;
  return (
    <div className="grid gap-2 text-[13px] break-words">
      <Progress tryIt={tryIt} view={view} />
      <Trouble failed={view?.state === "failed"} text={shown} />
    </div>
  );
}

function Progress({
  tryIt,
  view,
}: Readonly<{ tryIt: TryIt; view: TryItView | null | undefined }>) {
  const t = useTranslation().t;
  return (
    <>
      {view?.state === "starting" && (
        <p role="status" className="flex items-center gap-2">
          <LoaderCircle aria-hidden className="size-4 flex-none animate-spin" />
          {t(`tryIt.step.${view.step ?? "copy"}`)}
        </p>
      )}
      {view?.state === "running" && <Running tryIt={tryIt} view={view} />}
    </>
  );
}

function Trouble({
  failed,
  text,
}: Readonly<{ failed: boolean; text: string | null }>) {
  const t = useTranslation().t;
  if (!text) return null;
  return (
    <div role="alert" className="grid gap-1 text-destructive">
      {failed && <strong>{t("tryIt.couldNot")}:</strong>}
      <Markdown text={text} />
    </div>
  );
}

// The copy runs: its version, how to open it again or stop it, and when it
// stops by itself.
function Running({ tryIt, view }: Readonly<{ tryIt: TryIt; view: TryItView }>) {
  const t = useTranslation().t;
  const where = tryIt.blocked ? "runningOpen" : "running";
  return (
    <div className="grid gap-2">
      <p role="status">
        {t(`tryIt.${where}`, { commit: (view.commit ?? "").slice(0, 7) })}
      </p>
      {view.note && <p className="text-muted-foreground">{view.note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="pill" variant="outline" onClick={tryIt.press}>
          <ExternalLink aria-hidden />
          {t("tryIt.open")}
        </Button>
        <Button size="pill" variant="outline" onClick={tryIt.stop}>
          <Square aria-hidden />
          {t("tryIt.stop")}
        </Button>
      </div>
      {tryIt.blocked && (
        <p className="text-muted-foreground">{t("tryIt.tabBlocked")}</p>
      )}
      <p className="text-muted-foreground">{t("tryIt.until")}</p>
    </div>
  );
}

// How the project's release.after hook went for the last release (it
// publishes or deploys it, factory.json): running, done, or failed with its
// last lines and Run again. Nothing when the project declares no hook or
// none has run since the factory started.

import { CircleCheck, CircleX, LoaderCircle, RotateCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type ReleasesView } from "@/api/client";
import { queryClient } from "@/api/query";
import { Button } from "@/components/ui/button";
import { CARD } from "@/components/page-bits";
import { cn } from "@/lib/utils";

type Connected = Extract<ReleasesView, { connected: true }>;

export function AfterRelease({ view }: Readonly<{ view: Connected }>) {
  const t = useTranslation().t;
  const [working, setWorking] = useState(false);
  const [said, say] = useState<string | null>(null);
  const after = view.after;
  if (!view.hook || !after) return null;
  const again = () => {
    setWorking(true);
    say(null);
    post("/api/releases/after", {})
      .then(() =>
        queryClient.invalidateQueries({ queryKey: ["/api/releases"] }),
      )
      .then(
        () => {
          setWorking(false);
        },
        (error: unknown) => {
          setWorking(false);
          say(messageOf(error));
        },
      );
  };
  return (
    <section
      aria-labelledby="after-release"
      className={cn(CARD, "mt-6 grid gap-2 px-5 py-3.5 text-[13px]")}
    >
      <div className="flex flex-wrap items-center gap-2">
        {after.state === "running" && (
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
        )}
        {after.state === "done" && (
          <CircleCheck aria-hidden className="size-4 text-emerald-600" />
        )}
        {after.state === "failed" && (
          <CircleX aria-hidden className="size-4 text-destructive" />
        )}
        <h2 id="after-release" className="font-semibold">
          {t(`releases.after.${after.state}`, { number: after.number })}
        </h2>
        {after.state === "failed" && (
          <Button
            size="sm"
            variant="outline"
            className="ml-auto"
            disabled={working}
            onClick={again}
          >
            <RotateCw aria-hidden />
            {t("releases.after.again")}
          </Button>
        )}
      </div>
      {after.said && (
        <pre className="max-h-64 overflow-auto rounded-md bg-muted px-3 py-2 text-[12px] whitespace-pre-wrap">
          {after.said}
        </pre>
      )}
      {said && <p className="text-destructive">{said}</p>}
    </section>
  );
}

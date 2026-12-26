// The last release on its way out, step by step: its version and notes on
// GitHub, what GitHub's own workflows do with it, each under its own name,
// and the project's release hook. A step that failed shows why, and Run
// again where this sign-in may.

import { CircleCheck, CircleX, LoaderCircle, RotateCw } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { ReleasesView } from "@/api/client";
import { queryClient } from "@/api/query";
import { CARD } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { RELEASES_KEY, useAction } from "./actions";
import { ParcelHead } from "./parcel-head";
import { goingOf, type Going } from "./view";

type Connected = Extract<ReleasesView, { connected: true }>;

// How often GitHub is asked while a run goes on.
const ASK_EVERY_MS = 10_000;

const TITLES: Record<
  Going,
  "releases.onItsWay" | "releases.notRolledOut" | "releases.shipped"
> = {
  running: "releases.onItsWay",
  failed: "releases.notRolledOut",
  shipped: "releases.shipped",
};

export function StepsBox({ view }: Readonly<{ view: Connected }>) {
  const t = useTranslation().t;
  const going = goingOf(view);
  const running = going === "running";
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      void queryClient.invalidateQueries({ queryKey: RELEASES_KEY });
    }, ASK_EVERY_MS);
    return () => {
      clearInterval(timer);
    };
  }, [running]);
  return (
    <section
      aria-labelledby="last-release"
      className={cn(CARD, "grid gap-4 p-6 text-[13px]")}
    >
      <div className="flex items-center gap-4">
        <ParcelHead size={36} />
        <h2 id="last-release" className="text-[15px] font-semibold">
          {t(TITLES[going], { number: view.last })}
        </h2>
      </div>
      <ol className="grid gap-3">
        <Step state="done" name={t("releases.steps.github")} />
        {view.runs.map((run) => (
          <RunStep key={run.id} run={run} />
        ))}
        {view.hook && view.after && <HookStep after={view.after} />}
      </ol>
    </section>
  );
}

type State = Connected["runs"][number]["state"];

function Step({
  state,
  name,
  children,
}: Readonly<{ state: State; name: string; children?: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <li className="grid gap-2">
      <span className="flex items-center gap-2 font-medium">
        {state === "running" && (
          <LoaderCircle aria-hidden className="size-4 animate-spin" />
        )}
        {state === "done" && (
          <CircleCheck aria-hidden className="size-4 text-emerald-600" />
        )}
        {state === "failed" && (
          <CircleX aria-hidden className="size-4 text-destructive" />
        )}
        <span className="min-w-0 break-words">{name}</span>
        <span className="sr-only">{t(`releases.stepStates.${state}`)}</span>
      </span>
      {children && <div className="grid gap-2 pl-6">{children}</div>}
    </li>
  );
}

function Lines({ said }: Readonly<{ said: string | null }>) {
  if (!said) return null;
  return (
    <pre className="max-h-64 overflow-auto rounded-md bg-muted px-3 py-2 text-[12px] whitespace-pre-wrap">
      {said}
    </pre>
  );
}

function Again({ path, body }: Readonly<{ path: string; body: object }>) {
  const t = useTranslation().t;
  const action = useAction();
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="w-fit"
        disabled={action.working}
        onClick={() => {
          action.ask(path, body);
        }}
      >
        <RotateCw aria-hidden />
        {t("releases.runAgain")}
      </Button>
      {action.said && <p className="text-destructive">{action.said}</p>}
    </>
  );
}

function RunStep({ run }: Readonly<{ run: Connected["runs"][number] }>) {
  const t = useTranslation().t;
  return (
    <Step state={run.state} name={run.name}>
      <a
        href={run.url}
        target="_blank"
        rel="noreferrer"
        className="w-fit font-medium text-muted-foreground underline underline-offset-2"
      >
        {t("releases.seeOnGitHub")}
      </a>
      <Lines said={run.said} />
      {run.state === "failed" &&
        (run.again ? (
          <Again
            path="/api/releases/runs/again"
            body={{ id: String(run.id) }}
          />
        ) : (
          <p className="text-muted-foreground">{t("releases.mayNotRun")}</p>
        ))}
    </Step>
  );
}

function HookStep({
  after,
}: Readonly<{ after: NonNullable<Connected["after"]> }>) {
  const t = useTranslation().t;
  return (
    <Step state={after.state} name={t("releases.steps.hook")}>
      <Lines said={after.said} />
      {after.state === "failed" && (
        <Again path="/api/releases/after" body={{}} />
      )}
    </Step>
  );
}

// How a prototype runs, said plainly under its screen: Starting…, Ready, or
// Doesn't start with the line of its start's output that says what went
// wrong, Show more (the last lines it printed) and Try again. Nothing while
// Tinker makes it (its name tag says so), nor when Tinker could not work out
// how to start the app (start-setup.tsx says that).

import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { Button } from "@/components/ui/button";

type Said =
  | { kind: "line"; words: string; dot: string | null }
  | { kind: "failed"; why: string; output: string[] }
  | null;

// What to say of it now.
export function runSaid(run: VersionRun | undefined, t: TFunction): Said {
  if (!run || run.making || run.startProblem !== null) return null;
  if (run.state === "starting")
    return { kind: "line", words: t("explore.starting"), dot: "bg-blue" };
  if (run.state === "failed")
    return {
      kind: "failed",
      why: run.problem ?? t("explore.board.stopped"),
      output: run.output,
    };
  if (run.state === "running")
    return {
      kind: "line",
      // What is odd about it, too (not shared with the team).
      words: [t("explore.board.ready"), run.problem]
        .filter(Boolean)
        .join(" · "),
      dot: "bg-success",
    };
  return run.problem ? { kind: "line", words: run.problem, dot: null } : null;
}

export function RunState({
  run,
  retry,
}: Readonly<{
  run: VersionRun | undefined;
  retry: () => Promise<unknown>;
}>) {
  const t = useTranslation().t;
  const said = runSaid(run, t);
  if (!said) return null;
  if (said.kind === "failed")
    return <DoesNotStart why={said.why} output={said.output} retry={retry} />;
  return (
    <div role="status" className="flex min-w-0 items-center gap-1.5 text-xs">
      {said.dot && (
        <span className={`size-2 flex-none rounded-full ${said.dot}`} />
      )}
      <span className="min-w-0 truncate text-foreground-2" title={said.words}>
        {said.words}
      </span>
    </div>
  );
}

function DoesNotStart({
  why,
  output,
  retry,
}: Readonly<{
  why: string;
  output: string[];
  retry: () => Promise<unknown>;
}>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <div
      role="status"
      className="nodrag grid gap-2 rounded-lg bg-[#fdf0ef] px-3 py-2 text-xs text-foreground-2"
    >
      <p className="break-words">
        <span className="mr-1.5 inline-block size-2 rounded-full bg-destructive" />
        {t("explore.board.doesNotStart", { why })}
      </p>
      {open && output.length > 0 && (
        <pre
          aria-label={t("explore.board.outputLabel")}
          className="nowheel max-h-48 overflow-auto rounded-md bg-card p-2 font-mono text-[11px] leading-snug whitespace-pre-wrap"
        >
          {output.join("\n")}
        </pre>
      )}
      <div className="flex items-center gap-2">
        <Button size="pill-sm" variant="ring" onClick={retry}>
          {t("explore.board.tryAgain")}
        </Button>
        {output.length > 0 && (
          <button
            type="button"
            aria-expanded={open}
            className="font-medium text-blue hover:underline"
            onClick={() => {
              setOpen(!open);
            }}
          >
            {t(open ? "explore.board.hideOutput" : "explore.board.showOutput")}
          </button>
        )}
      </div>
    </div>
  );
}

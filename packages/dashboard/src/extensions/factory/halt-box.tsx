// A stop that asks nothing: one sentence, the button that helps, and what
// the programs said behind Show details, its lines kept
// (docs/design/patterns/stuck.md). No answer box: nothing is asked.

import { ChevronDown, CircleHelp } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { type Halt, haltText, haltTitle } from "@/lib/halt-words";
import { cn } from "@/lib/utils";

export function HaltBox({
  halt,
  mark = false,
  action,
  also,
}: Readonly<{
  halt: Halt;
  // One more line under it: what else the button settles.
  also?: string | null;
  mark?: boolean;
  action?: ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex items-start gap-2">
        {mark && (
          <CircleHelp
            aria-hidden
            className="mt-[3px] size-3.5 flex-none text-muted-foreground"
          />
        )}
        <div className="grid min-w-0 gap-1 break-words">
          <p className="text-[15px] leading-snug font-semibold">
            {haltTitle(halt, t)}
          </p>
          <p className="text-[13px] text-muted-foreground">
            {haltText(halt, t)}
          </p>
          {also && <p className="text-[13px] text-muted-foreground">{also}</p>}
        </div>
      </div>
      <HaltLog detail={halt.detail} action={action} />
    </div>
  );
}

// The button that helps, and what the programs said behind Show details.
export function HaltLog({
  detail,
  action,
  wrap = false,
}: Readonly<{ detail: string; action?: ReactNode; wrap?: boolean }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  if (!action && !detail) return null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {action}
        {detail && (
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
            }}
          >
            <ChevronDown aria-hidden className={open ? "rotate-180" : ""} />
            {t(open ? "factory.halt.hide" : "factory.halt.show")}
          </Button>
        )}
      </div>
      {open && (
        <pre
          tabIndex={0}
          aria-label={t("factory.halt.log")}
          className={cn(
            "max-h-72 min-w-0 overflow-auto rounded-lg border border-border bg-card p-3 font-mono text-xs leading-relaxed",
            wrap && "break-words whitespace-pre-wrap",
          )}
        >
          {detail}
        </pre>
      )}
    </>
  );
}

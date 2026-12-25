// What Sieve's view on the Signals page shares: Sieve's face in its round
// tile and the pills.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { KOBOLDS } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

const sieve = KOBOLDS.find((kobold) => kobold.id === "sorter");

// Sieve in a round tile, 32px: only in the stack of new signals.
export function SieveFace() {
  return (
    <span className="grid size-8 flex-none place-items-center overflow-hidden rounded-full bg-surface">
      <KoboldHead
        size={30}
        hat={sieve?.hat}
        color={sieve?.color}
        className="mt-0.5"
      />
    </span>
  );
}

// "Backlog #12", a link that opens the issue.
export function BacklogFrom({
  signal,
}: Readonly<{
  signal: SignalRow & { issue: NonNullable<SignalRow["issue"]> };
}>) {
  const t = useTranslation().t;
  return (
    <a
      href={signal.issue.url}
      target="_blank"
      rel="noreferrer"
      aria-label={t("signals.sieve.openIssue", { number: signal.issue.number })}
      className="text-inherit no-underline hover:underline"
    >
      {t("signals.sieve.fromBacklog", { number: signal.issue.number })}
    </a>
  );
}

// How a pill looks: soft grey for the one to press first (Hand off, Yes),
// white with an outline for the other (Explore, No), and blue only for what
// starts Sieve's work or adds something to the page.
export type PillTone = "grey" | "outline" | "blue";

export const PILL_TONE: Record<PillTone, string> = {
  grey: "bg-secondary text-foreground hover:bg-[#e7e8ee]",
  outline: "border border-border bg-panel text-foreground hover:bg-hover",
  blue: "bg-blue text-blue-foreground hover:bg-blue/90",
};

// A small round button.
export function PillButton({
  tone,
  busy = false,
  disabled = false,
  describedBy,
  onClick,
  children,
}: Readonly<{
  tone: PillTone;
  busy?: boolean;
  disabled?: boolean;
  // What the press is about, when its words do not say.
  describedBy?: string;
  onClick: () => unknown;
  children: ReactNode;
}>) {
  return (
    <Button
      busy={busy}
      disabled={disabled}
      onClick={onClick}
      aria-describedby={describedBy}
      className={cn(
        "h-auto gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium transition-[background] duration-[120ms]",
        PILL_TONE[tone],
      )}
    >
      {children}
    </Button>
  );
}

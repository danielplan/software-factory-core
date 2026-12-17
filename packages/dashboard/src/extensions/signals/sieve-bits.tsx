// What Sieve's view on the Signals page shares: Sieve's face in its round
// tile, the kinds' icons (as drawn in the agreed sketch) and the pills.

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

// "Backlog · #12", a link that opens the issue.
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

const ICONS = {
  handoff: (
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
  ),
  explore: (
    <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
  ),
  dismiss: <path d="M18 6 6 18M6 6l12 12" />,
  tryIt: <path d="M7 4.5v15l12-7.5z" />,
  tryAgain: <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.5h-4.5" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export function Icon({ name }: Readonly<{ name: keyof typeof ICONS }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className="size-[14px] flex-none fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      {ICONS[name]}
    </svg>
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
  onClick,
  children,
}: Readonly<{
  tone: PillTone;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => unknown;
  children: ReactNode;
}>) {
  return (
    <Button
      busy={busy}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-auto gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium transition-[background] duration-[120ms]",
        PILL_TONE[tone],
      )}
    >
      {children}
    </Button>
  );
}

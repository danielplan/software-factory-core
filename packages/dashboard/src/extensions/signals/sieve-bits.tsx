// What Sieve's view on the Signals page shares: Sieve's face in its round
// tile, the persona's, the kinds' icons (as drawn in the agreed sketch),
// the two buttons, and a signal's type in its colour.

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { FaceOf, SourceIcon } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { KOBOLDS } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

const sieve = KOBOLDS.find((kobold) => kobold.id === "sorter");

// Sieve in a round tile: 32px, or 26px small.
export function SieveFace({ small = false }: Readonly<{ small?: boolean }>) {
  return (
    <span
      className={cn(
        "grid flex-none place-items-center overflow-hidden rounded-full bg-surface",
        small ? "size-[26px]" : "size-8",
      )}
    >
      <KoboldHead
        size={small ? 24 : 30}
        hat={sieve?.hat}
        color={sieve?.color}
        className="mt-0.5"
      />
    </span>
  );
}

// A persona's face, the same size as Sieve's; for an issue from the
// board's Backlog, its source's icon.
export function PersonaOf({
  signal,
  small = false,
}: Readonly<{ signal: SignalRow | undefined; small?: boolean }>) {
  const size = small ? 26 : 32;
  if (signal?.source === "backlog")
    return <SourceIcon source="backlog" size={size} />;
  return <FaceOf face={signal?.personaFace ?? null} size={size} />;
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

const ICONS: Record<string, ReactNode> = {
  handoff: (
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
  ),
  explore: (
    <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
  ),
  dismiss: <path d="M18 6 6 18M6 6l12 12" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
};

export function Icon({
  name,
}: Readonly<{ name: "handoff" | "explore" | "dismiss" | "more" }>) {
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

const TYPE_COLOUR: Record<SignalRow["type"], string> = {
  bug: "text-type-bug",
  request: "text-type-request",
  idea: "text-type-request",
  feedback: "text-[#c7841f]",
  question: "text-[#c7841f]",
};

export function TypeWord({ type }: Readonly<{ type: SignalRow["type"] }>) {
  const t = useTranslation().t;
  return (
    <span className={cn("text-[12px] font-medium", TYPE_COLOUR[type])}>
      {t(`signals.sieve.types.${type}`)}
    </span>
  );
}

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

// An issue from the Backlog says its title, then its text under it.
export function issueWords(signal: SignalRow): {
  title: string;
  text: string;
} | null {
  if (!signal.issue) return null;
  const { title } = signal.issue;
  const text = signal.text.startsWith(title)
    ? signal.text.slice(title.length).trim()
    : signal.text;
  return { title, text };
}

const ICONS: Record<string, ReactNode> = {
  handoff: (
    <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" />
  ),
  explore: (
    <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3" />
  ),
  later: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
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
}: Readonly<{ name: "handoff" | "explore" | "later" | "dismiss" | "more" }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className="size-[15px] flex-none fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round]"
    >
      {ICONS[name]}
    </svg>
  );
}

// A round button: dark for the one to press first, soft grey for the rest.
export function PillButton({
  dark,
  busy = false,
  disabled = false,
  onClick,
  children,
}: Readonly<{
  dark: boolean;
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
        "h-auto gap-[7px] rounded-full px-[15px] py-[7px] text-[13.5px] font-medium transition-[background] duration-[120ms]",
        dark
          ? "bg-foreground text-white hover:bg-[#2a3042]"
          : "bg-secondary text-foreground hover:bg-[#e7e8ee]",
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

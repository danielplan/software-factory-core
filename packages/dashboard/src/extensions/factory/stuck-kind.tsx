// The four reasons a card waits for the owner, each with its icon and colour,
// so they tell apart at a glance.

import {
  CircleX,
  Hourglass,
  KeyRound,
  type LucideIcon,
  MessageCircle,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import type { StuckKind } from "@/lib/stuck-view";

export const KIND: Record<
  StuckKind,
  { Icon: LucideIcon; colour: string; ink: string }
> = {
  decide: { Icon: MessageCircle, colour: "#2f6fdb", ink: "#2f6fdb" },
  need: { Icon: KeyRound, colour: "#e0a11a", ink: "#9a6412" },
  cant: { Icon: CircleX, colour: "#d9534f", ink: "#b3282d" },
  sessions: { Icon: Hourglass, colour: "#6b7280", ink: "#545a68" },
};

export function KindChip({ kind }: Readonly<{ kind: StuckKind }>) {
  const t = useTranslation().t;
  const { Icon, colour, ink } = KIND[kind];
  return (
    <span
      data-kind={kind}
      className="inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{
        color: ink,
        backgroundColor: `color-mix(in srgb, ${colour} 14%, transparent)`,
      }}
    >
      <Icon aria-hidden className="size-3" />
      {t(`builder.kind.${kind}`)}
    </span>
  );
}

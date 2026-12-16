// The round icon in front of a signal: what type it is (a bug, a wish or
// feedback), in the colours the page's types have everywhere.

import { Bug, Lightbulb, MessageSquareHeart } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

const LOOK = {
  bug: { icon: Bug, tone: "bg-type-bug/10 text-type-bug" },
  wish: { icon: Lightbulb, tone: "bg-type-request/10 text-type-request" },
  feedback: {
    icon: MessageSquareHeart,
    tone: "bg-type-feedback/10 text-type-feedback",
  },
} as const;

export function TypeIcon({ type }: Readonly<{ type: SortGroup["type"] }>) {
  const t = useTranslation().t;
  const { icon: Glyph, tone } = LOOK[type];
  const label = t(`signals.sieve.groupType.${type}`);
  return (
    <span
      role="img"
      title={label}
      aria-label={label}
      className={cn("grid size-[30px] place-items-center rounded-full", tone)}
    >
      <Glyph aria-hidden strokeWidth={2} className="size-[15px]" />
    </span>
  );
}

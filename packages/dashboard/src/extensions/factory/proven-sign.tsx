// Try it's word on a card, as one small sign: "Works, 2 not tried" (green),
// "Needs you" (amber), "Broken" (red). A card with neither a word nor ticks
// shows none, and a merged card only what was left open (verdict-sign.ts).

import { CircleAlert, CircleCheck, CircleQuestionMark } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import { doneSign, reviewSign } from "./verdict-sign";

const LOOK = {
  good: {
    tint: "bg-success/12 text-solved-foreground",
    Icon: CircleCheck,
  },
  look: { tint: "bg-warning/15 text-[#9a6412]", Icon: CircleQuestionMark },
  broken: { tint: "bg-type-bug/10 text-type-bug", Icon: CircleAlert },
} as const;

export function ProvenSign({
  proven,
  verdict,
  done = false,
  className,
}: Readonly<{
  proven: FactoryCard["proven"];
  verdict: FactoryCard["verdict"];
  // A merged card.
  done?: boolean;
  className?: string;
}>) {
  const t = useTranslation().t;
  const sign = (done ? doneSign : reviewSign)(t, proven, verdict);
  if (!sign) return null;
  const { tint, Icon } = LOOK[sign.tone];
  return (
    <span
      className={cn(
        "inline-flex min-h-5 w-fit items-center gap-1 rounded-md px-1.5 text-xs font-medium",
        tint,
        className,
      )}
    >
      <Icon aria-hidden className="size-3 flex-none" />
      {sign.words}
    </span>
  );
}

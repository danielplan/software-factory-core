// The status sign on a card: one small coloured icon and a few words, top
// right, only when the card is in a special case (building, asking, paused,
// held, stuck). Where it is built and the whole sentence are on hover.

import {
  CircleAlert,
  Hammer,
  Hourglass,
  MessageCircle,
  Pause,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";
import { cn } from "@/lib/utils";

import { signWords, type Tint } from "./sign-look";

const WORDS: Record<Tint, string> = {
  blue: "text-blue",
  amber: "text-[#b7791f]",
  grey: "text-muted-foreground",
  red: "text-type-bug",
};

const ICONS = {
  building: Hammer,
  asks: MessageCircle,
  paused: Pause,
  held: Hourglass,
  stuck: CircleAlert,
  "no-sign": Hourglass,
} as const;

export function StatusSign({ card }: Readonly<{ card: FactoryCard }>) {
  const t = useTranslation().t;
  const sign = card.sign;
  if (!sign) return null;
  const words = signWords(sign, t);
  const Icon = ICONS[sign.state];
  return (
    <span
      title={`${words.why} (${words.where})`}
      className={cn(
        "ml-auto inline-flex min-w-0 items-center gap-1 text-xs font-semibold",
        WORDS[words.tint],
      )}
    >
      <Icon aria-hidden strokeWidth={2.2} className="size-3.5 flex-none" />
      <span className="truncate">{words.label}</span>
    </span>
  );
}

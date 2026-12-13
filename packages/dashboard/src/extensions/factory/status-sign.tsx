// The status sign on a card in Building: a small coloured dot and a few
// words (what the builder is doing, or why it is not), and under it where
// the card is built; the whole sentence on hover. The same on every computer
// that reads the board (sign-look.ts has the words).

import { useTranslation } from "react-i18next";

import type { FactoryCard } from "@/api/client";
import { cn } from "@/lib/utils";

import { signWords, type Tint } from "./sign-look";

// The dot and the words' tint: blue while it builds, amber when it waits
// (for you, for the usage limit, for a sign), grey when held, red when stuck.
const DOT: Record<Tint, string> = {
  blue: "bg-blue",
  amber: "bg-warning",
  grey: "bg-muted-foreground",
  red: "bg-type-bug",
};
const WORDS: Record<Tint, string> = {
  blue: "bg-wash text-wash-foreground",
  amber: "bg-solving text-solving-foreground",
  grey: "bg-wrong text-wrong-foreground",
  red: "bg-open text-open-foreground",
};

export function StatusSign({ card }: Readonly<{ card: FactoryCard }>) {
  const t = useTranslation().t;
  const sign = card.sign;
  if (!sign) return null;
  const words = signWords(sign, t);
  return (
    <span
      title={words.why}
      className="flex w-full min-w-0 flex-col items-start gap-0.5"
    >
      <span
        className={cn(
          "inline-flex max-w-full items-start gap-1.5 rounded-md px-2 py-1 text-xs leading-snug font-medium",
          WORDS[words.tint],
        )}
      >
        <span
          aria-hidden
          className={cn(
            "mt-1 size-2 flex-none rounded-full",
            DOT[words.tint],
            sign.state === "building" && "motion-safe:animate-pulse",
          )}
        />
        {/* A pause's reason and time are the point: they wrap, not cut. */}
        <span className="min-w-0 break-words">{words.label}</span>
      </span>
      <span className="max-w-full truncate text-xs text-muted-foreground">
        {words.where}
      </span>
    </span>
  );
}

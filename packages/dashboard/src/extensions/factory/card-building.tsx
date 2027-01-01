// What a board card says about where it is built, and on the card this
// computer is building right now: Bolt, hammering on a block beside him, with
// what he does in a speech bubble. He and his hammer are the only things that
// move on the board for a build; with reduced motion they stand still.
// Both rows take the card's width and never widen it (`w-0 min-w-full`): a
// long computer name or step is cut with an ellipsis; only the lines that say
// why it takes longer (Claude out of reach, a merge first) wrap instead.

import { Laptop } from "lucide-react";
import { useTranslation } from "react-i18next";

import { BOLT_NAME, BoltFace } from "./bolt";
import { cn } from "@/lib/utils";

export function BoltSays({ words }: Readonly<{ words: string }>) {
  const t = useTranslation().t;
  // A step's name may be cut; that Claude is out of reach, or why the checks
  // take longer, is read whole.
  const whole =
    words === t("factory.where.unreachable") ||
    words === t("factory.where.mergeFirst");
  return (
    <span className="mt-0.5 flex w-0 min-w-full items-center gap-2.5">
      <HammeringBolt />
      <span
        title={words}
        className={cn(
          "min-w-0 rounded-[10px] rounded-bl-[3px] bg-blue/10 px-2.5 py-1 text-[13px] font-semibold text-blue",
          whole ? "leading-[1.35] break-words" : "truncate",
        )}
      >
        {words}
      </span>
    </span>
  );
}

// Drawn in one 68×44 box: Bolt (44×44), his hammer and the block it hits.
// The hammer swings away from him, so it never touches his head.
function HammeringBolt() {
  return (
    <svg
      width={48}
      height={31}
      viewBox="0 0 68 44"
      role="img"
      aria-label={BOLT_NAME}
      className="flex-none overflow-visible"
    >
      <g className="motion-safe:animate-hammer-step">
        <g className="origin-[22px_39px] motion-safe:animate-hammer-lean">
          <BoltFace
            size={44}
            eyesClassName="origin-[22px_29px] motion-safe:animate-blink"
          />
        </g>
        <g className="origin-[44px_37px] [transform:rotate(20deg)] motion-safe:animate-hammer-hit">
          <path
            d="M44 37 L44 20"
            stroke="#8a5a2b"
            strokeWidth={3}
            strokeLinecap="round"
          />
          <rect x={37.5} y={15} width={13} height={7.5} rx={2} fill="#4b5563" />
        </g>
      </g>
      <rect x={54} y={38} width={13} height={6} rx={1.5} fill="#e0b070" />
    </svg>
  );
}

export function WhereLine({
  where,
}: Readonly<{ where: { words: string; title: string } }>) {
  return (
    <span
      title={where.title}
      className="flex w-0 min-w-full items-center gap-1 text-xs"
    >
      <Laptop aria-hidden className="size-3.5 flex-none" />
      <span className="truncate">{where.words}</span>
    </span>
  );
}

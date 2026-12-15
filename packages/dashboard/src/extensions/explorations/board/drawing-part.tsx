// What the team does in a screen sketch: use it, to see how it works (tabs
// switch, switches and checkboxes flip, and in a few screens a part that
// leads on takes them to the next while they try the flow), and pick one of
// an open part's answers, said to Doodle at once. Nothing else is said from
// the sketch: changes are asked in the chat.

import { Check } from "lucide-react";
import { createContext, type ReactNode, use, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export type PartPicked = { screen?: number; part: number; picked: string };

// Given by the drawing's card: an answer picked. None: the sketch is only
// shown, and its answers are not picked.
export const PartPick = createContext<((picked: PartPicked) => void) | null>(
  null,
);

// Given by the drawing's card: words said to Doodle as the team's own, from
// a spot of a sketch that says something (data-say). None: the sketch is only
// shown.
export const Say = createContext<((words: string) => void) | null>(null);

// While the team tries a flow: go to another screen of it. None: the
// screens are all shown, side by side.
export const GoTo = createContext<((screen: number) => void) | null>(null);

// What a tap on a part of a sketch does: the board does not attach it.
export const USE = { "data-sketch-use": "" } as const;

// An open part's answers, picked right in the sketch: the one picked is
// said to Doodle and stays marked until the sketch is redrawn.
export function PartChoices({
  screen,
  part,
  choices,
}: Readonly<{ screen?: number; part: number; choices: string[] }>) {
  const t = useTranslation().t;
  const pick = use(PartPick);
  const [picked, setPicked] = useState<string | null>(null);
  if (!pick) return null;
  return (
    <div className="nodrag nopan flex flex-wrap gap-1" {...USE}>
      {choices.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={picked === choice}
          className={cn(
            "tap-target relative flex max-w-full items-center gap-1 rounded-xl border px-2 py-0.5 text-left text-[11px] font-medium break-words transition-colors duration-200",
            picked === choice
              ? "border-blue bg-blue text-white"
              : "border-blue/35 bg-card text-blue hover:bg-wash",
          )}
          onClick={() => {
            setPicked(choice);
            pick({ screen, part, picked: choice });
          }}
        >
          {picked === choice && (
            <Check aria-label={t("sketch.part.sent")} className="size-3" />
          )}
          {choice}
        </button>
      ))}
    </div>
  );
}

// A part that takes you to another screen while the team tries the flow:
// a button around it then, marked as the way on; otherwise just the part.
export function GoesOn({
  goes,
  children,
}: Readonly<{ goes: number | undefined; children: ReactNode }>) {
  const go = use(GoTo);
  if (!go || goes === undefined) return <>{children}</>;
  return (
    <button
      type="button"
      {...USE}
      className="nodrag nopan -mx-1 rounded-md px-1 text-left ring-1 ring-blue/40 transition-[box-shadow,background-color] duration-200 hover:bg-wash/60 hover:ring-2 focus-visible:ring-2 focus-visible:outline-none"
      onClick={() => {
        go(goes);
      }}
    >
      {children}
    </button>
  );
}

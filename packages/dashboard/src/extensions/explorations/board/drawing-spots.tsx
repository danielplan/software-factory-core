// A spot in a drawing still open for the team: marked quietly where it is
// open, a dashed slot naming what is open, like an empty space still to
// fill. The board never asks: Doodle asks the question once, in the chat's
// question box, and redraws the drawing with the answer (decision 0068).
// An older drawing's open was the question itself: its question mark goes.

import { CircleDashed } from "lucide-react";

import { cn } from "@/lib/utils";

export function OpenSpot({
  open,
  fallback = "",
  className,
}: Readonly<{
  open: string | undefined;
  // An open part of a screen with its question in its words.
  fallback?: string;
  className?: string;
}>) {
  const question = (open ?? fallback).trim().replace(/\?$/, "").trimEnd();
  if (!question) return null;
  return (
    <span
      className={cn(
        "flex items-start gap-1.5 rounded-[8px] border border-dashed border-blue/35 px-2 py-1.5 text-[11.5px] leading-snug font-medium text-blue",
        className,
      )}
    >
      <CircleDashed aria-hidden className="mt-px size-3.5 flex-none" />
      {question}
    </span>
  );
}

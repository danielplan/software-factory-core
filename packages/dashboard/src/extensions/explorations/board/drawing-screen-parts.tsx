// The small parts of a UI sketch (drawing-screen.tsx): the tones, a badge,
// the search field, an item of a list and an input.

import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { Spotted } from "./drawing-spots";
import type { Thing } from "./nodes";

type ScreenDrawing = Extract<
  Extract<Thing, { kind: "drawing" }>["drawing"],
  { form: "screen" }
>;
type Part = ScreenDrawing["parts"][number];

export const TONES: Record<NonNullable<Part["tone"]>, string> = {
  primary: "bg-blue text-white",
  secondary: "border border-line-soft text-foreground",
  info: "bg-wash text-blue",
  warning: "bg-[#fdf3e1] text-[#6b4600]",
  success: "bg-solved text-solved-foreground",
  danger: "bg-open text-open-foreground",
};

export function Badge({
  tone,
  text,
}: Readonly<{ tone: Part["tone"]; text: string }>) {
  return (
    <span
      className={cn(
        "shrink-0 justify-self-start rounded-full px-2 py-0.5 text-[10px] font-semibold",
        TONES[tone ?? "info"],
      )}
    >
      {text}
    </span>
  );
}

export function SearchPart({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-ground px-2.5 py-1.5 text-faint">
      <Search aria-hidden className="size-3" />
      {text || t("explore.drawing.search")}
    </span>
  );
}

// An item of a list: a round initial, its words and what is under them,
// and a badge on the right.
export function ItemPart({ part }: Readonly<{ part: Part }>) {
  return (
    <div className="flex items-center gap-2 border-b border-line-soft pb-1.5">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-wash text-[10px] font-semibold text-blue">
        {part.text
          .replace(/^\?\s*/, "")
          .slice(0, 1)
          .toUpperCase()}
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate font-medium">
          <Spotted text={part.text} />
        </span>
        {part.meta && (
          <span className="truncate text-[10.5px] text-faint">{part.meta}</span>
        )}
      </span>
      {part.label && <Badge tone={part.tone} text={part.label} />}
    </div>
  );
}

export function InputPart({ part }: Readonly<{ part: Part }>) {
  return (
    <span className="grid gap-0.5">
      {part.label && (
        <span className="text-[10.5px] font-medium text-label">
          {part.label}
        </span>
      )}
      <span className="rounded-md border border-line-soft px-2 py-1.5 text-faint">
        <Spotted text={part.text} />
      </span>
    </span>
  );
}

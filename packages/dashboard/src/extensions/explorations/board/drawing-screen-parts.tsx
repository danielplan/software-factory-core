// The small parts of a UI sketch (drawing-screen.tsx): the tones, a badge,
// the search field, an item of a list and an input.

import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import type { Thing } from "./nodes";

type ScreenDrawing = Extract<
  Extract<Thing, { kind: "drawing" }>["drawing"],
  { form: "screen" }
>;
type Part = ScreenDrawing["parts"][number];

export const TONES: Record<NonNullable<Part["tone"]>, string> = {
  primary: "bg-primary text-primary-foreground",
  secondary: "border border-border bg-card text-foreground",
  info: "bg-accent text-accent-foreground",
  warning: "bg-[#fdf3e1] text-[#6b4600]",
  success: "bg-solved text-solved-foreground",
  danger: "bg-destructive/10 text-destructive",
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
    <span className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1.5 text-muted-foreground">
      <Search aria-hidden className="size-3" />
      {text || t("sketch.search")}
    </span>
  );
}

// An item of a list: its words and what is under them, and a badge on the
// right.
export function ItemPart({ part }: Readonly<{ part: Part }>) {
  return (
    <div className="flex items-center gap-2 border-b border-border pb-1.5">
      <span className="grid min-w-0 flex-1">
        <span className="truncate font-medium">{part.text}</span>
        {part.meta && (
          <span className="truncate text-[10.5px] text-muted-foreground">
            {part.meta}
          </span>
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
        <span className="text-[10.5px] font-medium text-muted-foreground">
          {part.label}
        </span>
      )}
      <span className="rounded-md border border-border px-2 py-1.5 text-muted-foreground">
        {part.text}
      </span>
    </span>
  );
}

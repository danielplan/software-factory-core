// A member's quiet line in the group chat: a small face, its name and a few
// muted words, no bubble. Used where a full message would be too much:
// Tinker done with a prototype, the Expert raising its hand. Pressing it
// does what the line is for (show the thing on the board, open the point).

import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function QuietLine({
  face,
  name,
  color,
  children,
  open,
  onPress,
}: Readonly<{
  face: ReactNode;
  name: string;
  color: string;
  children: ReactNode;
  // Open or folded, when the line opens something under it.
  open?: boolean;
  onPress?: () => void;
}>) {
  return (
    <button
      type="button"
      aria-expanded={open}
      onClick={onPress}
      className="group flex max-w-[94%] items-center gap-2 self-start rounded-lg py-0.5 pr-2 text-left text-[12px] text-muted-foreground hover:text-foreground"
    >
      <span className="flex w-[26px] flex-none justify-center">{face}</span>
      <span className="font-semibold" style={{ color }}>
        {name}
      </span>
      <span className="min-w-0">{children}</span>
      {open !== undefined && (
        <ChevronRight
          aria-hidden
          className={cn(
            "size-3 flex-none transition-transform",
            open && "rotate-90",
          )}
        />
      )}
    </button>
  );
}

// The small still green dot: someone is at work here (a working kobold, a
// card's Live tab). It never moves, and is never the only sign.

import { cn } from "@/lib/utils";

export function WorkDot({ className }: Readonly<{ className?: string }>) {
  return (
    <span
      aria-hidden
      data-work-dot
      className={cn(
        "block size-[7px] flex-none rounded-full bg-success",
        className,
      )}
    />
  );
}

// The small hammer sign: someone is at work here (a working kobold, a card's
// Live tab). It bobs, and stands still when the computer asks for calm.

import { Hammer } from "lucide-react";

import { cn } from "@/lib/utils";

export function HammerSign({ className }: Readonly<{ className?: string }>) {
  return (
    <Hammer
      aria-hidden
      strokeWidth={2.4}
      className={cn(
        "size-3 flex-none text-blue motion-safe:animate-bob",
        className,
      )}
    />
  );
}

// The switches on a prototype, outside the app: which made-up data it
// shows, a labelled row of short segments that never wrap.

import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// A labelled row of segments.
export function SwitchRow({
  label,
  role,
  children,
}: Readonly<{
  label: string;
  role: "tablist" | "group";
  children: ReactNode;
}>) {
  return (
    <div className="nodrag flex items-center gap-2">
      <span className="w-14 flex-none text-[11px] text-muted-foreground">
        {label}
      </span>
      <div
        role={role}
        aria-label={label}
        className="flex flex-wrap gap-0.5 rounded-[9px] bg-[#f3f4f7] p-0.5"
      >
        {children}
      </div>
    </div>
  );
}

// One segment: a letter or a short word, the picked one raised.
export function Segment({
  on,
  role,
  title,
  busy = false,
  onPick,
  children,
}: Readonly<{
  on: boolean;
  role?: "tab";
  title?: string;
  // Being made now: it shows it loads, and is not on yet.
  busy?: boolean;
  onPick: () => void;
  children: ReactNode;
}>) {
  return (
    <button
      type="button"
      role={role}
      aria-selected={role ? on : undefined}
      aria-pressed={role ? undefined : on}
      title={title}
      aria-busy={busy || undefined}
      onClick={onPick}
      className={cn(
        "inline-flex h-6 min-w-7 items-center justify-center gap-1 rounded-[7px] px-2 text-xs",
        on
          ? "bg-card font-semibold text-foreground shadow-[0_1px_2px_rgb(20_24_36/0.12)]"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {busy && (
        <LoaderCircle
          aria-hidden
          className="size-3 flex-none animate-spin text-blue"
        />
      )}
      {children}
    </button>
  );
}

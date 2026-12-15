// One of the two folding groups of sorted things (Ready to hand off, To
// explore): a title with a chevron that folds it, an action at the right end
// of the title when there is one (Hand off N), and the cards under it. Open
// to begin with; folded, its cards are out of reach of the keyboard too.

import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";

import { cn } from "@/lib/utils";

export function ThingGroup({
  title,
  action,
  children,
}: Readonly<{ title: string; action?: ReactNode; children: ReactNode }>) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex min-h-7 items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex cursor-pointer items-center gap-1 rounded-md py-0.5 pr-1.5 text-[13px] font-semibold text-label hover:text-foreground"
        >
          <ChevronDown
            aria-hidden
            strokeWidth={2.2}
            className={cn(
              "size-4 flex-none transition-transform duration-200",
              !open && "-rotate-90",
            )}
          />
          {title}
        </button>
        {action && <span className="ml-auto">{action}</span>}
      </div>
      <div
        id={id}
        inert={!open}
        className={cn(
          "grid transition-[grid-template-rows] duration-200 ease-out",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="grid gap-2">{children}</div>
        </div>
      </div>
    </section>
  );
}

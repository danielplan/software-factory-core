// A folding group of tickets: its icon, name and count, an action at the
// right end when there is one, and the rows in one box. A ticket dragged onto
// the box goes to its end.

import { ChevronDown } from "lucide-react";
import { type DragEvent, type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

import { useAskedOpen } from "./use-asked-open";

export const DRAGGED = "text/x-ticket";

export const dragged = (event: DragEvent): string =>
  event.dataTransfer.getData(DRAGGED);

// Lets a dragged ticket be dropped here.
export function allowDrop(event: DragEvent) {
  if (event.dataTransfer.types.includes(DRAGGED)) event.preventDefault();
}

export function TicketGroup({
  icon,
  title,
  count,
  action,
  next = false,
  asked,
  onDrop,
  children,
}: Readonly<{
  icon: ReactNode;
  title: string;
  count: number;
  action?: ReactNode;
  // The team's plan, set apart a little.
  next?: boolean;
  // One of its tickets is asked for: it unfolds.
  asked: boolean;
  onDrop: (ticket: string) => void;
  children: ReactNode;
}>) {
  const [open, setOpen] = useAskedOpen(true, asked);
  const id = useId();
  return (
    <section className="mt-6" aria-label={title}>
      <div className="mx-1 mb-2 flex min-h-8 items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md text-left"
        >
          {icon}
          <h2 className="m-0 min-w-0 text-[15.5px] font-semibold break-words">
            {title}
          </h2>
          <span className="text-[13px] text-muted-foreground">{count}</span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 flex-none text-muted-foreground motion-safe:transition-transform",
              !open && "-rotate-90",
            )}
          />
        </button>
        {action && <span className="ml-auto flex-none">{action}</span>}
      </div>
      <div
        id={id}
        hidden={!open}
        onDragOver={allowDrop}
        onDrop={(event) => {
          const ticket = dragged(event);
          if (ticket) onDrop(ticket);
        }}
        className={cn(
          "divide-y divide-line-soft overflow-hidden rounded-[14px] border border-border bg-panel",
          next && "border-[#c3cdf4] shadow-[0_8px_24px_-20px_var(--blue)]",
        )}
      >
        {children}
      </div>
    </section>
  );
}

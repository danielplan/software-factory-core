// What a kobold did between its words, after shadcn's AI Elements Task
// pattern: a few steps as quiet lines, more of them folded into one line
// ("4 steps") that opens, built on Trace.

import type { ReactNode } from "react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";

export function Task({
  title,
  folded,
  children,
}: Readonly<{
  // The folded line's words; none: the steps show as they are.
  title: string;
  folded: boolean;
  children: ReactNode;
}>) {
  if (!folded) return <Trace className="gap-0.5">{children}</Trace>;
  return (
    <TraceCollapsible>
      <TraceCollapsibleTrigger className="text-[12px]">
        {title}
      </TraceCollapsibleTrigger>
      <TraceCollapsibleContent className="mt-1 grid gap-0.5 pl-3">
        {children}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}

// One step: an icon for its kind, what it did, and what it was about in
// quieter words ("Drew a sketch", then "The thank-you page"); the one under way
// shimmers.
export function TaskItem({
  icon,
  about,
  running = false,
  children,
}: Readonly<{
  icon?: ReactNode;
  about?: string;
  running?: boolean;
  children: ReactNode;
}>) {
  return (
    <TraceLine className="text-[12px]" status={running ? "running" : undefined}>
      {icon && <TraceIcon className="size-3.5">{icon}</TraceIcon>}
      <TraceTitle className="shrink-0">{children}</TraceTitle>
      {about && <span className="min-w-0 truncate text-faint">{about}</span>}
    </TraceLine>
  );
}

// What a kobold did between its words, after shadcn's AI Elements Task
// pattern: a few steps as quiet lines, more of them folded into one line
// ("4 steps") that opens, built on Trace.

import type { ReactNode } from "react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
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

export function TaskItem({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <TraceLine className="text-[12px]">
      <TraceTitle>{children}</TraceTitle>
    </TraceLine>
  );
}

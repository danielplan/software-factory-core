// An icon button's words in a tooltip, for the tidy row under a prototype
// compared with another: the icons there have no words of their own.

import type { ReactNode } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function IconTip({
  words,
  children,
}: Readonly<{ words: string; children: ReactNode }>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom">{words}</TooltipContent>
    </Tooltip>
  );
}

// The whole of a choice's option (its name, then what it means:
// option-text.ts) in the dashboard's tooltip, beside the option on the
// card, where its name is clamped to a few lines. Not a native title, which
// only a mouse reaches: the tooltip shows while the option is pointed at or
// has the keyboard's focus, and on a touch screen after a long press.

import { type ReactElement, useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { optionHint } from "./option-text";

type Option = { name: string; difference: string };

// The whole of an option, beside its button: shown while the button is
// pointed at or has the keyboard's focus (the tooltip's own ways), and on a
// touch screen after a long press, until a touch elsewhere or Escape.
export function OptionHint({
  option,
  children,
}: Readonly<{ option: Option; children: ReactElement }>) {
  const [open, setOpen] = useState(false);
  const [held, setHeld] = useState(false);
  const close = () => {
    setHeld(false);
    setOpen(false);
  };
  return (
    <Tooltip
      open={open || held}
      onOpenChange={(now) => {
        if (now) setOpen(true);
        else if (!held) setOpen(false);
      }}
    >
      <TooltipTrigger
        asChild
        onContextMenu={(event) => {
          // A long press on a touch screen (or a right click): show it and
          // keep it, instead of the browser's menu.
          event.preventDefault();
          setHeld(true);
        }}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent
        side="top"
        className="whitespace-pre-line"
        onPointerDownOutside={close}
        onEscapeKeyDown={close}
      >
        {optionHint(option)}
      </TooltipContent>
    </Tooltip>
  );
}

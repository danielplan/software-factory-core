// Words on a card shown whole; only when longer than they should be (older
// boards) folded to two lines, with a More that opens them and a Less that
// folds them again: seen and reached by mouse, keyboard and touch alike.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { folded } from "./option-text";

export function MoreText({
  text,
  most,
  className,
}: Readonly<{ text: string; most: number; className?: string }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const long = folded(text, most);
  return (
    <span className={cn("grid min-w-0 justify-items-start", className)}>
      <span className={cn("break-words", long && !open && "line-clamp-2")}>
        {text}
      </span>
      {long && (
        <button
          type="button"
          aria-expanded={open}
          className="nodrag text-[11.5px] font-medium text-blue hover:underline"
          onClick={(event) => {
            // Not the option's own click (choosing or ticking it).
            event.preventDefault();
            event.stopPropagation();
            setOpen(!open);
          }}
        >
          {t(open ? "explore.board.less" : "explore.board.more")}
        </button>
      )}
    </span>
  );
}

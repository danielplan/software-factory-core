// The parts of a screen sketch the team can use, to see how it works: tabs
// switch, checkboxes and switches flip. Only on the sketch, never said to
// Doodle.

import { Check } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { USE } from "./drawing-part";
import type { Thing } from "./nodes";

type Part = Extract<
  Extract<Thing, { kind: "drawing" }>["drawing"],
  { form: "screen" }
>["parts"][number];

const USED = "nodrag nopan transition-colors duration-200";

export function Tabs({ part }: Readonly<{ part: Part }>) {
  const [active, setActive] = useState(part.active ?? 0);
  return (
    <div className="flex gap-3 border-b border-border" role="tablist">
      {(part.items ?? []).map((tab, at) => (
        <button
          key={at}
          type="button"
          role="tab"
          aria-selected={at === active}
          {...USE}
          className={cn(
            USED,
            "-mb-px border-b-2 pb-1",
            at === active
              ? "border-primary font-semibold text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => {
            setActive(at);
          }}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}

export function Flip({ part }: Readonly<{ part: Part }>) {
  const [on, setOn] = useState(
    part.type === "toggle" ? part.checked !== false : part.checked === true,
  );
  const flip = () => {
    setOn(!on);
  };
  if (part.type === "toggle")
    return (
      <button
        type="button"
        role="switch"
        aria-checked={on}
        {...USE}
        className={cn(
          USED,
          "flex items-center justify-between gap-2 text-left",
        )}
        onClick={flip}
      >
        {part.text}
        <span
          className={cn(
            "flex h-4 w-7 items-center rounded-full p-0.5 transition-colors duration-200",
            on ? "justify-end bg-primary" : "bg-border",
          )}
        >
          <span className="size-3 rounded-full bg-card" />
        </span>
      </button>
    );
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      {...USE}
      className={cn(USED, "flex items-center gap-2 text-left")}
      onClick={flip}
    >
      <span
        className={cn(
          "grid size-3.5 place-items-center rounded-[4px] border transition-colors duration-200",
          on
            ? "border-primary bg-primary text-primary-foreground"
            : "border-foreground/25",
        )}
      >
        {on && <Check aria-hidden className="size-2.5" />}
      </span>
      {part.text}
    </button>
  );
}

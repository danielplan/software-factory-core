// What a kobold did, step by step: its trace, as in a terminal (dark, in a
// fixed-width font), each step with an icon for the kind of thing it did,
// the newest last, in view and lit while it works. A new step adds a row at
// the end; the oldest, once the window is full, fades out: no row moves.

import {
  AppWindow,
  BookOpen,
  CircleCheck,
  CircleX,
  FilePen,
  FlaskConical,
  GitBranch,
  Globe,
  ListTodo,
  type LucideIcon,
  MessageSquare,
  Package,
  Play,
  Search,
  ShieldCheck,
  SquareTerminal,
  Users,
  Wrench,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { nextRows, type Row, rowsOf, startRows } from "@/lib/trace-rows";
import { cn } from "@/lib/utils";

// The kind of a step, from its first words, with its icon and colour.
const KINDS: [RegExp, LucideIcon, string][] = [
  [/^Getting started/, Play, "text-[#7dd3fc]"],
  [/^(Editing|Writing)/, FilePen, "text-[#fbbf24]"],
  [/^Reading/, BookOpen, "text-[#a5b4fc]"],
  [/^(Searching|Looking for files|Looking through)/, Search, "text-[#a5b4fc]"],
  [/^Running the tests/, FlaskConical, "text-[#86efac]"],
  [/^Checking/, ShieldCheck, "text-[#86efac]"],
  [/^Working with git/, GitBranch, "text-[#f9a8d4]"],
  [/^Installing/, Package, "text-[#fdba74]"],
  [/^(Running|Building)/, SquareTerminal, "text-[#e5e7eb]"],
  [/^Asking a helper/, Users, "text-[#c4b5fd]"],
  [/^Looking up/, Globe, "text-[#7dd3fc]"],
  [/^In the browser/, AppWindow, "text-[#7dd3fc]"],
  [/^Updating its to-do/, ListTodo, "text-[#9ca3af]"],
  [/^Using/, Wrench, "text-[#9ca3af]"],
  [/^Finished/, CircleCheck, "text-[#86efac]"],
  [/^Stopped/, CircleX, "text-[#fca5a5]"],
];

function kindOf(step: string): { Icon: LucideIcon; tint: string } {
  const found = KINDS.find(([pattern]) => pattern.test(step));
  return found
    ? { Icon: found[1], tint: found[2] }
    : { Icon: MessageSquare, tint: "text-[#9ca3af]" };
}

export function AgentTrace({
  steps,
  live,
}: Readonly<{ steps: string[]; live: boolean }>) {
  const t = useTranslation().t;
  const end = useRef<HTMLOListElement>(null);
  const [rows, setRows] = useState(() => startRows(steps));
  // Rows from the first one this was shown with rise in; those it began with
  // are simply there.
  const [risen] = useState(steps.length);
  if (rows.steps !== steps) setRows(nextRows(rows, steps));
  useEffect(() => {
    const list = end.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [steps]);
  const shown = rowsOf(rows);
  return (
    <div className="overflow-hidden rounded-xl bg-[#0f1117] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]">
      <div className="flex items-center gap-1.5 border-b border-white/5 px-3 py-2">
        {["#ff5f57", "#febc2e", "#28c840"].map((dot) => (
          <span
            key={dot}
            className="size-2.5 rounded-full"
            style={{ background: dot }}
          />
        ))}
        <span className="ml-2 font-mono text-[11px] text-[#6b7280]">
          {t("builder.trace.steps", { count: steps.length })}
          {live && (
            <span className="ml-2 font-semibold">
              {t("builder.trace.live")}
            </span>
          )}
        </span>
      </div>
      <ol
        ref={end}
        className="grid max-h-[60vh] gap-1 overflow-y-auto px-3 py-2.5 font-mono text-[12px] leading-snug text-[#d1d5db]"
      >
        {steps.length === 0 && (
          <li className="text-[#6b7280]">{t("builder.trace.nothingYet")}</li>
        )}
        {rows.gone.map((row) => (
          <StepRow
            key={row.key}
            row={row}
            fading
            onFaded={() => {
              setRows((now) => ({
                ...now,
                gone: now.gone.filter((one) => one.key !== row.key),
              }));
            }}
          />
        ))}
        {shown.map((row, at) => (
          <StepRow
            key={row.key}
            row={row}
            rising={row.key >= risen}
            last={live && at === shown.length - 1}
          />
        ))}
      </ol>
    </div>
  );
}

// One step: its icon and words. A new one rises in; the one that dropped off
// the front fades out and is then taken away (`onFaded`).
function StepRow({
  row,
  last = false,
  rising = false,
  fading = false,
  onFaded,
}: Readonly<{
  row: Row;
  last?: boolean;
  rising?: boolean;
  fading?: boolean;
  onFaded?: () => void;
}>) {
  const { Icon, tint } = kindOf(row.step);
  return (
    <li
      aria-hidden={fading || undefined}
      onTransitionEnd={fading ? onFaded : undefined}
      className={cn(
        "flex min-w-0 gap-2",
        last && "text-white",
        rising && "motion-safe:animate-rise",
        // It starts as it was (shown) and goes to nothing; without motion it
        // is just not shown.
        fading &&
          "opacity-0 transition-opacity duration-300 starting:opacity-100 motion-reduce:hidden",
      )}
    >
      <Icon aria-hidden className={cn("mt-[2px] size-3.5 flex-none", tint)} />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {row.step}
        {last && (
          <span className="ml-1 inline-block h-3 w-1.5 translate-y-[1px] bg-[#d1d5db] motion-safe:animate-pulse" />
        )}
      </span>
    </li>
  );
}

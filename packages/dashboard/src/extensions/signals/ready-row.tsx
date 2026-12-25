// "3 bugs seen, ready to fix", with one Hand off for all of them; to open:
// each with what it breaks, where that was agreed, and its own Hand off. A tap
// on a bug opens its ticket in the list, which stays in its group. Only there
// when at least one is ready.

import { ArrowRight, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import type { SortGroup, SortingView } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import { PillButton } from "./sieve-bits";
import { useHandOffAll } from "./use-hand-off-all";
import { useThingAct } from "./use-thing-act";

function HandOff({
  busy,
  disabled,
  describedBy,
  onClick,
}: Readonly<{
  busy: boolean;
  disabled: boolean;
  describedBy: string;
  onClick: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <PillButton
      tone="blue"
      busy={busy}
      disabled={disabled}
      describedBy={describedBy}
      onClick={onClick}
    >
      <ArrowRight aria-hidden className="size-3.5" />
      {busy ? t("signals.sieve.handingOff") : t("signals.sieve.handOff")}
    </PillButton>
  );
}

function ReadyLine({
  group,
  working,
  onOpen,
  onSaid,
}: Readonly<{
  group: SortGroup;
  working: "handoff" | "dismiss" | null;
  onOpen: (id: string) => void;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const id = useId();
  const { busy, doing, act } = useThingAct(group, working, onSaid);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line-soft px-4 py-2.5 last:border-b-0">
      <button
        type="button"
        id={id}
        onClick={() => {
          onOpen(group.id);
        }}
        className="min-w-0 flex-1 basis-52 cursor-pointer rounded-md text-left text-[13.5px] break-words hover:underline"
      >
        {group.title}
        <span className="block text-[12.5px] text-muted-foreground">
          {t("signals.sieve.ready.agreed", { place: group.agreed })}
        </span>
        {group.failed && (
          <span className="block text-[12.5px] font-medium text-[#8a5a00]">
            {group.failed}
          </span>
        )}
      </button>
      <HandOff
        busy={doing === "handoff"}
        disabled={busy}
        describedBy={id}
        onClick={() => {
          act("handoff");
        }}
      />
    </li>
  );
}

export function ReadyRow({
  sorting,
  onOpen,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  onOpen: (id: string) => void;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const id = useId();
  const [open, setOpen] = useState(false);
  // Opened when one does not go, so that it can say why.
  const all = useHandOffAll((said) => {
    setOpen(true);
    onSaid(said);
  });
  const ready = sorting.groups.filter((one) => one.ready);
  if (ready.length === 0) return null;
  const workingOf = (group: SortGroup) =>
    sorting.working.find((one) => one.id === group.id)?.did ??
    (all.going.includes(group.id) ? ("handoff" as const) : null);
  const handing = all.busy || ready.every((one) => workingOf(one) !== null);
  return (
    <section className="mb-3 overflow-hidden rounded-[16px] border border-border bg-panel">
      <div className="flex items-center gap-3 pr-3">
        <button
          type="button"
          id={id}
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
          }}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-3 pl-4 text-left text-[14px]"
        >
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 flex-none text-muted-foreground",
              !open && "-rotate-90",
            )}
          />
          <span className="min-w-0 font-medium break-words">
            {t("signals.sieve.ready.title", { count: ready.length })}
          </span>
        </button>
        <HandOff
          busy={handing}
          disabled={handing}
          describedBy={id}
          onClick={() => {
            all.go(ready.map((one) => one.id));
          }}
        />
      </div>
      {open && (
        <ul className="m-0 list-none border-t border-line-soft p-0">
          {ready.map((group) => (
            <ReadyLine
              key={group.id}
              group={group}
              working={workingOf(group)}
              onOpen={onOpen}
              onSaid={onSaid}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

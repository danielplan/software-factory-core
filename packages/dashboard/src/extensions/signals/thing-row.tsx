// A ticket in the list: the round icon of its type, its title, one line, one
// button (Hand off, Yes, do it, or Explore) and dismiss. It opens in place
// (thing-open.tsx). Dragged, it moves into Next, between groups and into
// another order; without a mouse, Alt with the arrow keys moves it up or down
// while its title has the focus.

import { X } from "lucide-react";
import type { DragEvent, KeyboardEvent, Ref } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import { MainButton } from "./main-button";
import { ThingOpen, type Around } from "./thing-open";
import { TypeIcon } from "./thing-type";
import { allowDrop, dragged, DRAGGED } from "./ticket-group";
import { TryOutHintPill } from "./try-out-hint";
import { useAskedOpen, useShownWhenAsked } from "./use-asked-open";
import { type Doing, useThingAct } from "./use-thing-act";

// The one line under the title: why Sieve suggests it next, else what it says.
const lineOf = (group: SortGroup, next: boolean): string =>
  (next && group.nextWhy) || group.about || group.why;

function ThingWords({
  group,
  next,
  open,
}: Readonly<{ group: SortGroup; next: boolean; open: boolean }>) {
  const { t, i18n } = useTranslation();
  return (
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span className="text-[15px] font-medium break-words">
          {group.title}
        </span>
        {group.fresh.length > 0 && (
          <span className="rounded-full bg-wash px-2 py-px text-[11.5px] font-semibold text-blue">
            {t("signals.sieve.plusNew", { count: group.fresh.length })}
          </span>
        )}
        {group.type === "bug" && <TryOutHintPill tryOut={group.tryOut} />}
      </span>
      {!open && (
        <span className="line-clamp-1 text-[13px] break-words text-muted-foreground">
          {lineOf(group, next)}
        </span>
      )}
      {group.again && (
        <span className="block text-[12.5px] font-medium text-[#8a5a00]">
          {t("signals.sieve.again", {
            when: new Date(group.again.dismissed).toLocaleDateString(
              i18n.language,
              { day: "numeric", month: "short" },
            ),
            count: group.again.people,
          })}
        </span>
      )}
      {group.recurs?.length && (
        <span className="block text-[12.5px] text-muted-foreground">
          {t("signals.sieve.recurring", { count: group.recurs.length })}
        </span>
      )}
      {group.waits && group.waits !== "notOnBoard" && (
        <span className="block text-[12.5px] text-muted-foreground">
          {t(`signals.sieve.waits.${group.waits}`)}
        </span>
      )}
      {group.failed && (
        <span className="block text-[12.5px] font-medium text-[#8a5a00]">
          {group.failed}
        </span>
      )}
      {group.ticket?.number === null && (
        <span className="block text-[12.5px] text-muted-foreground">
          {t("signals.sieve.board.notYet")}
        </span>
      )}
    </span>
  );
}

function Dismiss({
  doing,
  disabled,
  onClick,
}: Readonly<{
  doing: Doing | null;
  disabled: boolean;
  onClick: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      title={t("signals.sieve.menu.dismiss")}
      aria-label={t("signals.sieve.menu.dismiss")}
      aria-busy={doing === "dismiss"}
      disabled={disabled}
      onClick={onClick}
      className="grid size-[30px] flex-none cursor-pointer place-items-center rounded-full text-faint hover:bg-secondary hover:text-foreground disabled:opacity-50 max-sm:hidden"
    >
      <X aria-hidden className="size-3.5" />
    </button>
  );
}

// What makes a row draggable, and a place to drop another one before it.
const dragProps = (
  group: SortGroup,
  open: boolean,
  onPlaceBefore: (ticket: string) => void,
) => ({
  draggable: !open,
  onDragStart: (event: DragEvent) => {
    event.dataTransfer.setData(DRAGGED, group.id);
    event.dataTransfer.effectAllowed = "move" as const;
  },
  onDragOver: allowDrop,
  onDrop: (event: DragEvent) => {
    const ticket = dragged(event);
    if (!ticket) return;
    event.stopPropagation();
    if (ticket !== group.id) onPlaceBefore(ticket);
  },
});

// Opens and folds the ticket; Alt with the arrow keys moves it.
function TitleButton({
  ref,
  group,
  around,
  open,
  onToggle,
}: Readonly<{
  ref: Ref<HTMLButtonElement>;
  group: SortGroup;
  around: Around;
  open: boolean;
  onToggle: () => void;
}>) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (!event.altKey) return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    around.onStep(event.key === "ArrowUp" ? -1 : 1);
  };
  return (
    <button
      ref={ref}
      type="button"
      aria-expanded={open}
      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
      onClick={onToggle}
      onKeyDown={onKeyDown}
      className="flex min-w-0 flex-1 cursor-pointer rounded-md text-left"
    >
      <ThingWords group={group} next={around.next} open={open} />
    </button>
  );
}

export function ThingRow({
  group,
  signals,
  working,
  around,
  asked,
  onShown,
  onSaid,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  // What is being done with it now (handed off along with others, too).
  working: Doing | null;
  around: Around;
  // Asked for from elsewhere on the page: it opens and comes into view.
  asked: boolean;
  onShown: () => void;
  onSaid: (said: string) => void;
}>) {
  const [open, setOpen] = useAskedOpen(false, asked);
  const title = useShownWhenAsked(asked, onShown);
  const acting = useThingAct(group, working, onSaid);
  const { busy, doing, leaving, act } = acting;
  const { onPlaceBefore } = around;
  return (
    <article
      aria-label={group.title}
      {...dragProps(group, open, onPlaceBefore)}
      className={cn(
        "bg-panel",
        !open && "cursor-grab",
        leaving && "animate-thing-out",
      )}
    >
      <div className="flex items-center gap-3 py-[11px] pr-2.5 pl-3.5">
        <span className="flex-none">
          <TypeIcon type={group.type} />
        </span>
        <TitleButton
          ref={title}
          group={group}
          around={around}
          open={open}
          onToggle={() => {
            setOpen(!open);
          }}
        />
        {!open && (
          <>
            <MainButton
              group={group}
              doing={doing}
              disabled={busy || leaving}
              tone="grey"
              act={act}
            />
            <Dismiss
              doing={doing}
              disabled={busy || leaving}
              onClick={() => {
                act("dismiss");
              }}
            />
          </>
        )}
      </div>
      {open && (
        <ThingOpen
          group={group}
          signals={signals}
          acting={acting}
          around={around}
        />
      )}
    </article>
  );
}

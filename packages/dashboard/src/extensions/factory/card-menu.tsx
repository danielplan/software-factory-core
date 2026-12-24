// The "more" menu in an opened card's head: Build next, for a card in To do
// (it goes on top of the column; greyed out there), and Delete card, which
// takes two clicks: the first asks "Delete #n?", the second deletes. A
// deleted card is closed as not planned on GitHub and taken off the board;
// not while the builder is on it. The board deletes it (and leaves it at
// once).

import { ArrowUpToLine, Ellipsis, Trash2, X } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

// Where the card stands in To do, and putting it on top.
export type BuildNext = {
  first: boolean;
  // The open cards it waits for: it goes first once they are done.
  waitsFor: number[];
  run: () => void;
};

export function CardMenu({
  number,
  building,
  buildNext,
  onDelete,
}: Readonly<{
  number: number;
  building: boolean;
  buildNext: BuildNext | null;
  onDelete: () => void;
}>) {
  const t = useTranslation().t;
  const [asking, setAsking] = useState(false);
  return (
    <Popover.Root
      onOpenChange={(open) => {
        // A menu opened again starts at the first click.
        if (!open) setAsking(false);
      }}
    >
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={t("factory.panel.more")}
          title={t("factory.panel.more")}
          className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-ground"
        >
          <Ellipsis aria-hidden className="size-4" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          className="z-50 grid w-60 gap-2 rounded-xl bg-card p-2 shadow-card ring-1 ring-border motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:zoom-in-95"
        >
          {asking ? (
            <>
              <p className="px-1 pt-1 text-[13px] text-foreground-2">
                {t("factory.remove.ask", { number })}
              </p>
              <div className="flex justify-end gap-1.5">
                <Button
                  variant="ghost"
                  size="pill-sm"
                  onClick={() => {
                    setAsking(false);
                  }}
                >
                  <X aria-hidden className="size-3.5" />
                  {t("factory.remove.cancel")}
                </Button>
                <Button variant="destructive" size="pill-sm" onClick={onDelete}>
                  <Trash2 aria-hidden className="size-3.5" />
                  {t("factory.remove.delete")}
                </Button>
              </div>
            </>
          ) : (
            <>
              {buildNext && <BuildNextItem {...buildNext} />}
              <button
                type="button"
                disabled={building}
                title={building ? t("factory.remove.builderOnIt") : undefined}
                onClick={() => {
                  setAsking(true);
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-foreground hover:bg-ground hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
              >
                <Trash2 aria-hidden className="size-3.5" />
                {t("factory.remove.deleteCard")}
              </button>
            </>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const ITEM =
  "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-foreground hover:bg-ground disabled:pointer-events-none disabled:opacity-50";

function BuildNextItem({ first, waitsFor, run }: Readonly<BuildNext>) {
  const t = useTranslation().t;
  const cards = waitsFor.map((one) => `#${String(one)}`).join(", ");
  return (
    <Popover.Close asChild>
      <button
        type="button"
        disabled={first}
        title={first ? t("factory.order.already") : undefined}
        onClick={run}
        className={ITEM}
      >
        <ArrowUpToLine aria-hidden className="size-3.5 flex-none" />
        <span className="grid">
          {t("factory.order.buildNext")}
          {!first && waitsFor.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {t("factory.order.goesFirst", { cards, count: waitsFor.length })}
            </span>
          )}
        </span>
      </button>
    </Popover.Close>
  );
}

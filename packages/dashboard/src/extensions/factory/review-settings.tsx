// The settings of Review, in a small dropdown at the head of its column:
// Auto-merge and Merge all. They sit here, where they act, and nowhere
// else. The icon turns when the menu opens; the menu fades and scales in
// (only with motion allowed).

import { Settings } from "lucide-react";
import { Popover } from "radix-ui";
import { useTranslation } from "react-i18next";

import { AutoMerge } from "./auto-merge";
import { MergeAll } from "./merge-all";

export function ReviewSettings({
  cards,
}: Readonly<{
  // How many cards wait in Review: Merge all is there only for some.
  cards: number;
}>) {
  const t = useTranslation().t;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={t("factory.reviewSettings")}
          title={t("factory.reviewSettings")}
          className="group grid size-6 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
        >
          <Settings
            aria-hidden
            className="size-3.5 transition-transform duration-300 group-data-[state=open]:rotate-90 motion-reduce:transition-none"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          className="z-30 grid w-64 gap-3 rounded-xl bg-card p-3 shadow-card ring-1 ring-border motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:zoom-in-95"
        >
          <AutoMerge />
          {cards > 0 && <MergeAll />}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

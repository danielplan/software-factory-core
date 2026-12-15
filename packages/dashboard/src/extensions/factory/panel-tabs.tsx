// The three tabs of a card's panel and what each holds: Live (only while an
// agent works on the card; the panel opens on it), Card and Activity (with
// the "ask for a change" box fixed at its foot in Review).

import { Tabs } from "radix-ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { CardPanel as Panel } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import type { FactoryCard } from "@/api/schemas/factory";
import type { Waiting } from "./answer-text";
import type { Chip } from "./card-chip";
import type { Place } from "./card-view";
import { ChangeBox } from "./change-box";
import { History } from "./card-history";
import { CardTab } from "./panel-card";
import { type Tab, tabOf } from "./panel-tab";
import { Live } from "./panel-live";

// What the board knows of a card already (factory-page.tsx): the card itself
// (its title shows while its panel loads, its sign, where it came from and
// whose factory builds it), the column it is in, what the builder did on it
// so far, the question it waits on (the same one the box above the columns
// shows) and whether an agent works on it right now.
export type Known = {
  card: FactoryCard | null;
  place: Place | null;
  trace: string[];
  waiting: Waiting | null;
  working: boolean;
};

// The three tabs and what each holds.
export function Tabbed({
  panel,
  known,
  chip,
  onSent,
}: Readonly<{
  panel: Panel;
  known: Known;
  chip: Chip | null;
  onSent: () => void;
}>) {
  const [chosen, choose] = useState<Tab | null>(null);
  const { number } = panel;
  return (
    <Tabs.Root
      value={tabOf(chosen, known.working)}
      onValueChange={(next) => {
        choose(next as Tab);
      }}
      className="flex min-h-0 flex-1 flex-col"
    >
      <TabList working={known.working} count={panel.said.length} />
      <Tabs.Content value="live" className={BODY}>
        <Live
          panel={panel}
          card={known.card}
          chip={chip}
          trace={known.trace}
          onSent={onSent}
        />
      </Tabs.Content>
      <Tabs.Content value="card" className={BODY}>
        <CardTab
          panel={panel}
          card={known.card}
          place={known.place}
          waiting={known.waiting}
          working={known.working}
          onSent={onSent}
        />
      </Tabs.Content>
      <Tabs.Content
        value="activity"
        className="flex min-h-0 flex-1 animate-fade-in flex-col"
      >
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <History number={number} said={panel.said} trace={known.trace} />
        </div>
        {known.place === "review" && panel.pullRequest?.state === "OPEN" && (
          <div className="border-t border-border-soft px-5 py-4">
            <ChangeBox number={number} onSent={onSent} />
          </div>
        )}
      </Tabs.Content>
    </Tabs.Root>
  );
}

// A tab's body: scrolls on its own, its content fades in.
const BODY = "min-h-0 flex-1 animate-fade-in overflow-y-auto px-5 py-5";

const TRIGGER = cn(
  "relative inline-flex items-center gap-1.5 px-0.5 pt-3 pb-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground",
  "after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-transparent after:transition-colors",
  "data-[state=active]:text-foreground data-[state=active]:after:bg-foreground",
);

// Live only while an agent works on the card; Card and Activity always.
function TabList({
  working,
  count,
}: Readonly<{ working: boolean; count: number }>) {
  const t = useTranslation().t;
  return (
    <Tabs.List
      aria-label={t("factory.panel.tabs.label")}
      className="flex gap-5 border-b border-border-soft px-5"
    >
      {working && (
        <Tabs.Trigger value="live" className={TRIGGER}>
          <span
            aria-hidden
            className="size-1.5 rounded-full bg-blue motion-safe:animate-pulse"
          />
          {t("factory.panel.tabs.live")}
        </Tabs.Trigger>
      )}
      <Tabs.Trigger value="card" className={TRIGGER}>
        {t("factory.panel.tabs.card")}
      </Tabs.Trigger>
      <Tabs.Trigger value="activity" className={TRIGGER}>
        {t("factory.panel.tabs.activity")}
        {count > 0 && (
          <span className="grid h-4 min-w-4 place-items-center rounded-full bg-ground px-1 text-[10px] font-semibold text-muted-foreground">
            {count}
          </span>
        )}
      </Tabs.Trigger>
    </Tabs.List>
  );
}

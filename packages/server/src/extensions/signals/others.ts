// A ticket another computer wrote: the board has it, its signals stay over
// there. It is taken onto this page as somebody's own, so Sieve here adds to
// it and never writes over it.

import { GROUP_ICONS, type KobbleStore } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import type { SortGroup } from "./sorter-helpers.ts";
import { isGroupLabel, topicOf } from "./ticket-text.ts";

type Seen = {
  number: number;
  title: string;
  url: string | null;
  body: string;
  labels: string[];
  bug: boolean;
};

const textOf = (body: string): string =>
  (body.split("\n---")[0] ?? "").replaceAll(/<!--[\s\S]*?-->/g, "").trim();

function ticket(seen: Seen, id: string): SortGroup {
  const detail = textOf(seen.body);
  const label = seen.labels.find(isGroupLabel);
  return {
    id,
    title: seen.title,
    why: "Written on another computer.",
    signals: [],
    kind: seen.bug ? "handoff" : "explore",
    topic: label ? topicOf(label) : null,
    about: detail.split("\n\n")[0] ?? "",
    detail,
    type: seen.bug ? "bug" : "feedback",
    area: null,
    proposals: [],
    again: null,
    card: null,
    exploration: null,
    moved: false,
    fresh: [],
    tryOut: null,
    ticket: {
      number: seen.number,
      url: seen.url,
      borrowed: false,
      wrote: null,
      theirs: true,
    },
  };
}

// The group's icon, as the other computer kept it on the board.
async function iconOf(cards: Cards, label: string) {
  try {
    const about = await cards.labelAbout?.(label);
    return GROUP_ICONS.find((one) => one === about);
  } catch {
    return undefined;
  }
}

export async function takeOver(
  store: KobbleStore,
  cards: Cards,
  seen: Seen,
): Promise<void> {
  const label = seen.labels.find(isGroupLabel);
  const icon = label ? await iconOf(cards, label) : undefined;
  const sorting = store.sorting();
  const here = [
    ...sorting.groups.map((one) => one.ticket),
    ...(sorting.closing ?? []),
  ];
  if (here.some((one) => one?.number === seen.number)) return;
  const most = Math.max(
    0,
    ...sorting.groups.map((one) => Number(one.id.slice(2))),
  );
  const taken = ticket(seen, `G-${String(most + 1)}`);
  store.saveSorting({
    ...sorting,
    groups: [...sorting.groups, taken],
    ...(icon && taken.topic
      ? { icons: { [taken.topic]: icon, ...sorting.icons } }
      : {}),
  });
}

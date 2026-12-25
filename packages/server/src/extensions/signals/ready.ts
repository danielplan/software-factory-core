// Which clear bugs are ready to hand off: seen by the try-out, so one press
// of a person sends them. Nothing is sent by itself. The rule is code, so a
// project's own files for Sieve cannot loosen it, and Sieve has no tool to
// hand off. Also: taking back one that went by itself before that.

import type { KobbleStore } from "@software-factory/core";

import { AUTO_FIX_LABEL, type Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import type { Sorting, SortGroup } from "./sorter-helpers.ts";

// Why a clear bug is not ready, as the page says it.
export type Waits =
  "takenBack" | "about" | "notOnBoard" | "notTried" | "untried" | "notSeen";

// What a ticket still waits for: null when it is ready, undefined when it is
// no clear bug.
export function waitsFor(group: SortGroup): Waits | null | undefined {
  if (group.type !== "bug" || group.way !== "clear" || !group.agreed)
    return undefined;
  const tried = group.tryOut?.state;
  const reasons: [Waits, boolean][] = [
    ["takenBack", group.takenBack === true],
    ["about", group.card !== null || group.exploration !== null],
    ["notOnBoard", !group.ticket?.number],
    ["notTried", tried === undefined],
    ["untried", tried === "waiting" || tried === "running"],
    ["notSeen", tried !== "seen"],
  ];
  return reasons.find(([, holds]) => holds)?.[0] ?? null;
}

// Each ticket as the page is told it: ready, or what a clear one waits for.
export const withReadiness = <Group extends SortGroup>(
  groups: readonly Group[],
): (Group & { ready?: true; waits?: Waits })[] =>
  groups.map((one) => {
    const waits = waitsFor(one);
    if (waits === undefined) return one;
    return waits ? { ...one, waits } : { ...one, ready: true };
  });

const numberOf = (id: string | null): number => Number(id?.slice(1));

// One that went by itself goes back to Signals, while no one has started on
// its card. It is then a normal ticket, never counted as ready again.
export async function takeBack(
  at: string,
  on: { store: KobbleStore; cards: () => Cards },
): Promise<void> {
  const entry = on.store
    .sorting()
    .done.find((one) => one.at === at && one.auto && one.group);
  if (!entry?.group) throw new Refused("There is nothing to take back.");
  const number = numberOf(entry.id);
  const cards = on.cards();
  const { stage } = await cards.show(number);
  if (stage !== "todo" && stage !== "backlog")
    throw new Refused(
      `#${String(number)} is being worked on already: stop it on the Factory page first.`,
    );
  await cards.move(number, "backlog");
  await cards.removeLabels?.(number, [AUTO_FIX_LABEL]);
  restore(on.store, entry.group, entry);
}

function restore(
  store: KobbleStore,
  group: SortGroup,
  entry: Sorting["done"][number],
): void {
  for (const id of group.signals) {
    const signal = store.get("signals", id);
    if (signal) store.put("signals", { ...signal, status: "new", to: null });
  }
  const now = store.sorting();
  store.saveSorting({
    ...now,
    groups: [...now.groups, { ...group, takenBack: true }],
    done: now.done.filter((one) => one !== entry && one.at !== entry.at),
  });
}

// What one row can do in the list it is in: plan it next or not, take
// another before it, move up or down, edit.

import type { SortGroup } from "@/api/schemas/signals";

import type { Around } from "./thing-open";
import { stepTo } from "./step-to";
import type { Arrange } from "./use-arrange";

export function aroundOf({
  group,
  list,
  next,
  topics,
  arrange,
}: Readonly<{
  group: SortGroup;
  list: readonly SortGroup[];
  next: boolean;
  topics: string[];
  arrange: Arrange;
}>): Around {
  const ids = list.map((one) => one.id);
  return {
    next,
    topics,
    onNext: (into) => {
      void arrange.place({ group: group.id, next: into, before: null });
    },
    onPlaceBefore: (ticket) => {
      void arrange.place({
        group: ticket,
        next,
        ...(next ? {} : { topic: group.topic }),
        before: group.id,
      });
    },
    onStep: (step) => {
      const before = stepTo(ids, group.id, step);
      if (before !== undefined)
        void arrange.place({ group: group.id, next, before });
    },
    onEdit: (title, detail, topic) =>
      arrange.edit({ group: group.id, title, detail, topic }),
  };
}

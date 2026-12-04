// The goal behind an exploration, on the Goal card beside its problem:
// kept by the kobold (the question it asked, the person's words, whether
// they agreed) or written by a person on the card; read by the kobold and
// the Expert; and the kobold's push-backs, logged for the study.

import type { Exploration, KobbleStore } from "@software-factory/core";

import { logged } from "../../kobble/logged-store.ts";
import { pushbackEvent } from "../../kobble/usage-log.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import type { GoalTools } from "./goal-tool.ts";

// The goal, as the kobold keeps it (the question it asked about it, the
// person's words, whether they agreed) or as a person writes it on its
// card (their own words: agreed, nothing asked any more).
export function setGoal(
  store: KobbleStore,
  id: string,
  change: { text?: string; agreed?: boolean; asked?: string },
): Exploration["goal"] {
  const exploration = explorationOf(store, id);
  const before = exploration.goal ?? { text: "", agreed: false };
  const text = change.text?.trim() ?? before.text;
  if (change.agreed && !text)
    throw new Refused("A goal is agreed only once it is said: give its words.");
  // New words not agreed in the same breath are open again.
  const agreed =
    change.agreed ?? (text === before.text ? before.agreed : false);
  const asked = stillAsked(change, before.asked);
  const goal = { text, agreed, ...(asked && !agreed ? { asked } : {}) };
  store.put("explorations", { ...exploration, goal });
  return goal;
}

// The question still open about the goal: their words answer the one
// asked, unless a new one comes with them.
function stillAsked(
  change: { text?: string; asked?: string },
  before: string | undefined,
): string | undefined {
  if (change.asked !== undefined) return change.asked.trim();
  return change.text === undefined ? before : undefined;
}

// The goal as the kobold and the Expert read it: open or agreed, in the
// person's words, and the question about it still open.
export function goalWords({ goal }: Pick<Exploration, "goal">): string {
  if (!goal?.text && !goal?.asked) return "OPEN, not asked yet";
  const asked = goal.asked ? `; Doodle asked: “${goal.asked}”` : "";
  if (!goal.text) return `OPEN, not said yet${asked}`;
  const state = goal.agreed ? "agreed" : "OPEN, not agreed yet";
  return `${state}: ${goal.text}${asked}`;
}

// The kobold's goal tools in one exploration's conversation: each answers
// with the board as it is now.
export function goalTools(on: {
  store: () => KobbleStore;
  id: string;
  onChange: () => void;
  look: () => string;
}): GoalTools {
  return {
    setGoal: (change) => {
      setGoal(on.store(), on.id, change);
      on.onChange();
      return on.look();
    },
    pushBack: (pushed) => {
      const store = on.store();
      const goal = goalWords(explorationOf(store, on.id));
      logged(store, on.id, () => [pushbackEvent({ ...pushed, goal })]);
      return "Noted. Say it in a line or two (what they asked does not reach the goal because …, what might serve it better) and let them decide; go on with what they choose.";
    },
  };
}

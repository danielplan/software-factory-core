// Which tab of a card's panel shows: the owner's own choice; none yet: Live
// while an agent works on the card, else Card. Live is gone once the agent is
// (a panel left on Live goes to Card). Kept apart from the component so it is
// checked on its own.

export type Tab = "live" | "card" | "activity";

export function tabOf(chosen: Tab | null, working: boolean): Tab {
  if (chosen === "live" && !working) return "card";
  if (chosen !== null) return chosen;
  return working ? "live" : "card";
}

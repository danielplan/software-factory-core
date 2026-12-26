// The builder's own settings, in the factory's Settings tab: how many cards
// each lane works on at once, how long a card may take before a hand-off is
// kept for later, and whether work that passes its checks is merged at once.
// The builder's model is chosen with the other agents in model-setting.ts.
// Read again for each job, so a change counts from
// the next one. The same for the whole team, so they are kept in the
// factory's team.env, which git shares (team-file.ts).

import { readSettings } from "../parts/addresses.ts";
import { readGroup, type SettingGroup } from "../settings/setting-groups.ts";
import { PERSONAL_FILE, TEAM_FILE } from "../settings/team-file.ts";
import { agentModelKey, modelSettings } from "./model-setting.ts";

export const PARALLEL_KEY = "FACTORY_PARALLEL_CARDS";
export const BUILDER_MODEL_KEY = "FACTORY_BUILDER_MODEL";
export const ASK_OVER_KEY = "FACTORY_ASK_OVER_MINUTES";
export const MERGE_ON_GREEN_KEY = "FACTORY_MERGE_ON_GREEN";
const MERGE_ON_GREEN = "merge";
// A hand-off the builder will likely need longer than this for is kept for
// later, until the team says Build now.
const ASK_OVER_DEFAULT = 120;
const MOST_CARDS = 5;
// Most of a card's time goes to checks and looking at the result; Sonnet
// writes the code about twice as fast as Opus, and the checks catch what it
// gets wrong.
const BUILDER_DEFAULT = "sonnet";

export const builderSettings: SettingGroup = {
  id: "builder",
  name: "Builder",
  about: "How the factory works through the board's cards.",
  file: TEAM_FILE,
  formerly: PERSONAL_FILE,
  usedBy: [],
  fields: [
    {
      key: PARALLEL_KEY,
      label: "Cards at once",
      help: "How many cards the coach and the builder each work on at the same time, each in a working copy of its own.",
      kind: "number",
      default: "1",
      min: 1,
      max: MOST_CARDS,
    },
    {
      key: ASK_OVER_KEY,
      label: "Ask before long cards (minutes)",
      help: "When the builder will likely need longer than this for a handed-off idea, it is kept for later in Explorations until you press Build now. 0 sends every idea straight to To do.",
      kind: "number",
      default: String(ASK_OVER_DEFAULT),
      min: 0,
      max: 1440,
    },
    {
      key: MERGE_ON_GREEN_KEY,
      label: "When a card passes its checks",
      help: "Merge it at once: a card is merged by itself when Try it says it works and its checks pass on the newest main, also with lines still open; a card that needs you or is broken waits in Review. Wait for your review: every card waits in Review until you press Merge.",
      kind: "choice",
      default: "",
      choices: [
        { value: MERGE_ON_GREEN, label: "Merge it at once" },
        { value: "", label: "Wait for your review" },
      ],
    },
  ],
};

// Cards at once, from 1 to 5; 1 when the file says nothing usable.
export function parallelCards(root: string | null): number {
  if (!root) return 1;
  const value = Number(readGroup(builderSettings, root)[PARALLEL_KEY]);
  return Number.isInteger(value) && value >= 1
    ? Math.min(value, MOST_CARDS)
    : 1;
}

// The builder's prior model choice, carried by model-setting.ts now.
export function builderModel(root: string | null): string | undefined {
  if (!root) return BUILDER_DEFAULT;
  const values = readGroup(modelSettings, root);
  const key = agentModelKey("builder");
  if (key in values) {
    const selected = values[key]?.trim();
    return selected && selected !== "default" ? selected : undefined;
  }
  const old =
    values[BUILDER_MODEL_KEY] ??
    readGroup(builderSettings, root)[BUILDER_MODEL_KEY] ??
    readSettings(root, PERSONAL_FILE)[BUILDER_MODEL_KEY];
  return old === undefined ? BUILDER_DEFAULT : old.trim() || undefined;
}

// Minutes of building over which a hand-off is kept for later; 0 never
// keeps one; 120 when the file says nothing usable.
export function askOverMinutes(root: string | null): number {
  if (!root) return ASK_OVER_DEFAULT;
  const said = readGroup(builderSettings, root)[ASK_OVER_KEY];
  const value = Number(said);
  return said !== undefined &&
    said.trim() !== "" &&
    Number.isInteger(value) &&
    value >= 0
    ? value
    : ASK_OVER_DEFAULT;
}

// Whether the builder merges its own pull request when Try it says it works
// (merge on green); off unless the team chose it (decision 0070): the owner's
// Merge is what puts work into main.
export function mergesOnGreen(root: string | null): boolean {
  if (!root) return false;
  return (
    readGroup(builderSettings, root)[MERGE_ON_GREEN_KEY] === MERGE_ON_GREEN
  );
}

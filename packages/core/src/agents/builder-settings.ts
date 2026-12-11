// The builder's own settings, in the factory's Settings tab: how many cards
// each lane works on at once, how long a card may take before a hand-off is
// kept for later, whether work that passes its checks is merged at once,
// and the model the builder uses (Sonnet unless
// the team picks another, or none for the model for talking). Read again for each job, so a change counts from
// the next one. The same for the whole team, so they are kept in the
// factory's team.env, which git shares (team-file.ts).

import { readGroup, type SettingGroup } from "../settings/setting-groups.ts";
import { PERSONAL_FILE, TEAM_FILE } from "../settings/team-file.ts";
import { MODEL_CHOICES } from "./model-setting.ts";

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
      key: BUILDER_MODEL_KEY,
      label: "Builder's model",
      help: "The model for building and fixing cards, the work that reaches the product. Sonnet builds about twice as fast as Opus; the checks catch what it gets wrong.",
      kind: "choice",
      default: BUILDER_DEFAULT,
      choices: [
        { value: "", label: "As for talking (AI models)" },
        ...MODEL_CHOICES,
      ],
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
      help: "Merge it at once: the builder merges its own pull request, checks main again, and takes the change back out (with a new stuck card saying why) when main fails. Wait for your review: the pull request waits in Review until you press Merge.",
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

// The builder's model: Sonnet unless the team picked another; none (the
// model for talking) when the team picked "As for talking".
export function builderModel(root: string | null): string | undefined {
  if (!root) return BUILDER_DEFAULT;
  const value = readGroup(builderSettings, root)[BUILDER_MODEL_KEY];
  if (value === undefined) return BUILDER_DEFAULT;
  return value.trim() || undefined;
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

// Whether the builder merges its own pull request once every check passes
// (merge on green); off unless the team chose it (decision 0070): the owner's
// Merge, or Merge all, is what puts work into main.
export function mergesOnGreen(root: string | null): boolean {
  if (!root) return false;
  return (
    readGroup(builderSettings, root)[MERGE_ON_GREEN_KEY] === MERGE_ON_GREEN
  );
}

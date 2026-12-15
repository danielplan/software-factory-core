// How many prototypes this computer keeps running at once, and how long one
// nobody used keeps running: the prototypes of open explorations are kept
// ready (keeper.ts), and these keep a computer from being overloaded. Each
// computer's own (settings/prototypes.env, which git never sees): one
// computer runs more than another.

import { readGroup, type SettingGroup } from "@software-factory/core";

export const AT_ONCE_KEY = "FACTORY_PROTOTYPES_AT_ONCE";
export const IDLE_KEY = "FACTORY_PROTOTYPES_IDLE_HOURS";
export const REMOVE_KEY = "FACTORY_PROTOTYPES_REMOVE_AFTER_DAYS";

const AT_ONCE_DEFAULT = 3;
const MOST_AT_ONCE = 10;
// A working day and the night after it: one opened yesterday is still
// ready this morning.
const IDLE_DEFAULT = 24;
const MOST_IDLE = 24 * 30;
// Two weeks: an exploration left for a while still opens at once.
const REMOVE_DEFAULT = 14;
const MOST_REMOVE = 365;

export const runningSettings: SettingGroup = {
  id: "prototypes",
  name: "Prototypes",
  about:
    "The prototypes of open explorations are kept running, so they are ready when you open them. How many this computer runs at once, how long one nobody uses keeps running, and when its copy of the code is taken away to free the disk.",
  file: "settings/prototypes.env",
  usedBy: [],
  general: true,
  fields: [
    {
      key: AT_ONCE_KEY,
      label: "Prototypes running at once",
      help: "The most recently used ones keep running; the one used longest ago stops when another starts. It starts again when you open it.",
      kind: "number",
      default: String(AT_ONCE_DEFAULT),
      min: 1,
      max: MOST_AT_ONCE,
    },
    {
      key: IDLE_KEY,
      label: "Stop an unused prototype after (hours)",
      help: "A prototype nobody opened or changed for this long stops, until it is opened again. 0 keeps it running while its exploration is open.",
      kind: "number",
      default: String(IDLE_DEFAULT),
      min: 0,
      max: MOST_IDLE,
    },
    {
      key: REMOVE_KEY,
      label: "Take away an unused prototype's copy after (days)",
      help: "Each prototype has its own copy of the code, a gigabyte or more. One nobody used for this long is taken away when it has nothing unsaved; opening it again makes it again. When the disk is nearly full, unused copies go sooner. 0 keeps them while their exploration is open.",
      kind: "number",
      default: String(REMOVE_DEFAULT),
      min: 0,
      max: MOST_REMOVE,
    },
  ],
};

function whole(
  root: string,
  key: string,
  fallback: number,
  most: number,
): number {
  const said = readGroup(runningSettings, root)[key];
  const value = Number(said);
  return said !== undefined &&
    said.trim() !== "" &&
    Number.isInteger(value) &&
    value >= 0
    ? Math.min(value, most)
    : fallback;
}

// How many prototypes run at once: from 1 to 10, 3 unless set.
export function prototypesAtOnce(root: string): number {
  return Math.max(1, whole(root, AT_ONCE_KEY, AT_ONCE_DEFAULT, MOST_AT_ONCE));
}

// After how many hours an unused prototype stops; 0 never, 24 unless set.
export function idleHours(root: string): number {
  return whole(root, IDLE_KEY, IDLE_DEFAULT, MOST_IDLE);
}

// After how many days an unused prototype's copy is taken away; 0 never,
// 14 unless set.
export function removeAfterDays(root: string): number {
  return whole(root, REMOVE_KEY, REMOVE_DEFAULT, MOST_REMOVE);
}

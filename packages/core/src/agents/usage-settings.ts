// The usage log's settings, for a study of how the factory is used: on
// unless the company switches it off, for the whole team (in team.env, which
// git shares), and each computer keeps its own log in a folder of its own
// choosing, next to the project by default (never in its repository). On by
// default while only test users use Kobble (decision 1006).

import { dirname, join, basename, isAbsolute } from "node:path";

import {
  readGroup,
  saveGroup,
  type SettingGroup,
} from "../settings/setting-groups.ts";
import { PERSONAL_FILE, TEAM_FILE } from "../settings/team-file.ts";

export const USAGE_KEY = "FACTORY_USAGE_LOG";
export const USAGE_FOLDER_KEY = "FACTORY_USAGE_FOLDER";
// What counts when nothing was chosen.
const USAGE_DEFAULT = "on";

export const usageSettings: SettingGroup = {
  id: "usage-log",
  name: "Usage log",
  about: [
    "A record of what happens in your explorations, for a study: what you, Doodle and the Expert say, the cards, your taps, drawings and files, the plan,",
    "what is sent, each change of the running app with pictures, and your team's own files for Doodle and the Expert.",
    "Switched on or off for the whole team; each computer keeps its own, and nothing is sent anywhere.",
  ].join(" "),
  file: TEAM_FILE,
  formerly: PERSONAL_FILE,
  usedBy: [],
  fields: [
    {
      key: USAGE_KEY,
      label: "Keep a usage log",
      help: "On (the standard): what happens in each exploration is written down, on each teammate's computer.",
      kind: "choice",
      default: USAGE_DEFAULT,
      choices: [
        { value: "off", label: "Off" },
        { value: "on", label: "On" },
      ],
    },
  ],
};

// What was chosen for the log; empty when nothing was.
function usageChoice(root: string): string {
  return readGroup(usageSettings, root)[USAGE_KEY]?.trim() ?? "";
}

// Whether the log is kept: anything chosen but "on" keeps it off.
export function usageIsOn(root: string): boolean {
  return (usageChoice(root) || USAGE_DEFAULT) === "on";
}

// Where this computer keeps its usage log: its own choice, in settings/.
export const usageFolderSettings: SettingGroup = {
  id: "usage-log-folder",
  name: "Usage log folder",
  about: "Where this computer keeps its usage log, when the log is on.",
  file: PERSONAL_FILE,
  usedBy: [],
  general: true,
  fields: [
    {
      key: USAGE_FOLDER_KEY,
      label: "Where it is kept",
      help: "A folder on this computer. Empty: next to the project, in <project>-usage.",
      kind: "text",
    },
  ],
};

// The usage log's folder when it is on; none when it is off.
export function usageFolder(root: string, project: string): string | null {
  if (!usageIsOn(root)) return null;
  const asked = readGroup(usageFolderSettings, root)[USAGE_FOLDER_KEY]?.trim();
  if (asked) return isAbsolute(asked) ? asked : join(project, asked);
  return join(dirname(project), `${basename(project)}-usage`);
}

// The line that says the log is on only because of the default: closed once
// on this computer, never shown again. Not a setting anybody chooses, so it
// is in no list of settings.
const usageNotice: SettingGroup = {
  id: "usage-log-notice",
  name: "Usage log notice",
  about: "Whether the line about the usage log was closed on this computer.",
  file: PERSONAL_FILE,
  usedBy: [],
  fields: [
    {
      key: "FACTORY_USAGE_NOTICE",
      label: "The line about the usage log",
      help: "closed: it was read and closed here.",
      kind: "text",
    },
  ],
};

export function usageNoticeDue(root: string): boolean {
  return (
    usageChoice(root) === "" &&
    readGroup(usageNotice, root).FACTORY_USAGE_NOTICE !== "closed"
  );
}

export function closeUsageNotice(root: string): void {
  saveGroup(usageNotice, root, { FACTORY_USAGE_NOTICE: "closed" });
}

export const UPDATE_KEY = "FACTORY_UPDATE_BY_ITSELF";

// Updates: whether the owner's folder takes the newest main from GitHub by
// itself, every few minutes. On unless the owner switched it off.
export const updateSettings: SettingGroup = {
  id: "updates",
  name: "Updates",
  about:
    "Bringing the newest version from GitHub into this folder, without git, once the work is merged.",
  file: PERSONAL_FILE,
  usedBy: [],
  general: true,
  fields: [
    {
      key: UPDATE_KEY,
      label: "Update by itself",
      help: "On (the standard): every few minutes, the newest version is taken when nothing here can be lost. Off: the sidebar says when one is ready. Either way, what the changes need is installed and the products start again.",
      kind: "choice",
      default: "on",
      choices: [
        { value: "off", label: "Off" },
        { value: "on", label: "On" },
      ],
    },
  ],
};

export function updatesByItself(root: string): boolean {
  return readGroup(updateSettings, root)[UPDATE_KEY] !== "off";
}

export function chooseUpdatesByItself(root: string, on: boolean): void {
  saveGroup(updateSettings, root, { [UPDATE_KEY]: on ? "on" : "off" });
}

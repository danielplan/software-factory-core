// This computer's name, as the other computers on a board see it: a card
// the builder works on shows where it is built ("Michele's Mac"). The name
// is the computer's own (its host name, tidied) unless the owner gave it
// another in Settings; kept in settings/, never shared, since each computer
// has its own.

import { hostname } from "node:os";

import { readSettings } from "../parts/addresses.ts";
import type { SettingGroup } from "../settings/setting-groups.ts";
import { PERSONAL_FILE } from "../settings/team-file.ts";

export const COMPUTER_NAME_KEY = "FACTORY_COMPUTER_NAME";

const LONGEST = 40;

export const computerSettings: SettingGroup = {
  id: "computer",
  name: "This computer",
  about:
    "How this computer is named on the cards it builds, for the people who watch the board from other computers.",
  file: PERSONAL_FILE,
  usedBy: [],
  fields: [
    {
      key: COMPUTER_NAME_KEY,
      label: "Computer name",
      help: "Shown on a card this computer builds, such as \"Michele's Mac\". Empty: the computer's own name.",
      kind: "text",
    },
  ],
};

// A name as one short line: no markup or line breaks, the host name's
// ".local" and dashes tidied.
export function cleanName(name: string): string {
  return name
    .replace(/\.(local|lan|home|fritz\.box)$/i, "")
    .replace(/[<>\r\n\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, LONGEST)
    .trim();
}

// The name for this computer: the one asked for in Settings, else its host
// name, tidied; "This computer" when it has none.
export function computerName(
  root: string | null,
  host: () => string = hostname,
): string {
  const asked = root
    ? readSettings(root, computerSettings.file)[COMPUTER_NAME_KEY]
    : undefined;
  return (
    cleanName(asked ?? "") ||
    cleanName(host().replace(/-/g, " ")) ||
    "This computer"
  );
}

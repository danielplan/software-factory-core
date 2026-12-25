// 0.16.8: a card has one page in place of the run file with its sections. The
// ground rules are the project's own file, so only the template's own
// sentences are changed; a changed one that still asks for a run file is
// left to the owner, said in a line.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SENTENCES: [string, string][] = [
  [
    "opens a run file named after its card, `runs/issue-<card number>-short-name.md` (no card, no run)",
    "gives every card one page, `runs/issue-<card number>-short-name.md` (no card, no page),",
  ],
  [
    "or the run's Later section before a run is called done.",
    "or on the card's page before the work is called done.",
  ],
  ["say why in the run.", "say why on the card's page."],
  [
    "and must pass before a run is done.",
    "and must pass before the work is done.",
  ],
  ["unless the run records why not.", "unless the card's page says why not."],
];

export function cardPageSaid(root: string): {
  done: string[];
  left: string[];
} {
  const file = join(root, "AGENTS.md");
  if (!existsSync(file)) return { done: [], left: [] };
  const read = readFileSync(file, "utf8");
  const said = SENTENCES.reduce(
    (text, [old, now]) => text.replace(old, now),
    read,
  );
  if (said !== read) writeFileSync(file, said);
  return {
    done:
      said === read
        ? []
        : ["The agents' ground rules ask for the card's page, not a run file."],
    left: /run file|run's (Later|Result|Status)/i.test(said)
      ? [
          "factory/AGENTS.md still asks for a run file: a card has one page now, free text with ticks and no form. Say so there by hand.",
        ]
      : [],
  };
}

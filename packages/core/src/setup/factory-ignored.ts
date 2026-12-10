// Every line the core keeps in a factory's .gitignore: what stays on this
// computer (its settings, the signal files, the pictures Kobble takes, a
// local board, the builders' scratch folder) and the team file git keeps
// anyway. Setup writes them all,
// and every upgrade adds the ones missing (the upgrade's migration), so the
// file git keeps already has them: Kobble adding a line while it runs
// changes nothing, and the owner's folder stays clean for updates.

import {
  addToGitignore,
  IGNORED_LOCAL_BOARD,
  IGNORED_LOOKS,
  IGNORED_SIGNALS,
  IGNORED_SUPPORT_PICTURES,
  IGNORED_TEST_SHOTS,
} from "../kobble/ignored.ts";
import { KEEP_TEAM_FILE } from "../settings/team-file.ts";

export const FACTORY_IGNORED = [
  "copies/",
  "settings/",
  IGNORED_SIGNALS,
  KEEP_TEAM_FILE,
  IGNORED_TEST_SHOTS,
  IGNORED_LOOKS,
  IGNORED_SUPPORT_PICTURES,
  ...IGNORED_LOCAL_BOARD,
  // Where a builder tries things in its copy (a package, a sample file): a
  // folder outside the copy is refused.
  "scratch/",
];

// The lines the factory's .gitignore lacks, added; those it added.
export function ignoreAllFactoryKeeps(factory: string): string[] {
  return FACTORY_IGNORED.filter((line) => addToGitignore(factory, line));
}

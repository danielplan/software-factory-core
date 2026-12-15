// Kobble's home folder on this computer: what is set once for every project
// lives here, outside any repository: the list of projects, the settings
// that are general (the AI models, the language, how many prototypes stay
// running), and the repositories fetched from a link.

import { homedir } from "node:os";
import { join } from "node:path";

// SOFTWARE_FACTORY_HOME moves it, as the tests do.
export function kobbleHome(
  env: Record<string, string | undefined> = process.env,
): string {
  return env.SOFTWARE_FACTORY_HOME || join(homedir(), ".software-factory");
}

// The folder holding the general settings, laid out like a factory folder
// (settings/factory.env), so a group is read the same way wherever it is.
export function generalRoot(home: string = kobbleHome()): string {
  return join(home, "general");
}

// Who hears what happens to the versions prototype mode runs (mode.ts):
// each change, before and after, and a version that crashed after it had
// come up. The explorations' keeper listens (keeper.ts).

import type { VersionRun } from "./mode.ts";

export type ModeListener = {
  changed?: (before: VersionRun, after: VersionRun) => void;
  crashed?: (idea: string, version: string) => void;
};

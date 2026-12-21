// Doodle found the version running somewhere its card does not know (or a
// start left it with no address): the card points there. Only a local
// address served from the version's own copy is taken, and never over the
// address of the start the factory made itself.

import { Refused } from "../refused.ts";
import { localAddress } from "./adopt.ts";
import type { PrototypeMode, VersionRun } from "./mode.ts";

export function setVersionAddress(
  mode: PrototypeMode,
  idea: string,
  version: string,
  address: string,
): VersionRun {
  const url = localAddress(address, mode.copyOf(idea, version).folder);
  const now = mode.runOf(idea, version);
  if (now.state === "running" && now.url && now.url !== url)
    throw new Refused(`It already runs at ${now.url}: use that address.`);
  mode.set(idea, version, {
    state: "running",
    url,
    problem: null,
    startProblem: null,
  });
  return mode.runOf(idea, version);
}

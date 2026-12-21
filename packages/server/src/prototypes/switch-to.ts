// A version switched to a situation: it starts again, as Start over does,
// with its data made for that one (the reset command told it in
// FACTORY_SITUATION). It shows the one it is made for as `switching` until
// it runs again. One that already shows it, or is being made for it, is
// left as it is; one that is starting for another is started again.

import { Refused } from "../refused.ts";
import { namedSituation } from "./own-situations.ts";
import type { PrototypeMode, VersionRun } from "./mode.ts";

export async function switchVersionTo(
  mode: PrototypeMode,
  idea: string,
  version: string,
  situation: string,
): Promise<VersionRun> {
  const key = namedSituation(mode.options.root, situation);
  const now = mode.runOf(idea, version);
  if (now.knows && !now.knows.includes(key))
    throw new Refused(
      "This prototype's copy of the code does not know that situation.",
    );
  const same = mode.situationOf(idea, version) === key;
  if (same && (now.state === "running" || now.state === "starting")) return now;
  mode.set(idea, version, { switching: key });
  return mode.again(idea, version);
}

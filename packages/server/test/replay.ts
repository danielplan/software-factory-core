// A recorded run replayed (decision 0083): the tool calls an agent really
// made, read from packages/server/test/recorded/<name>.json, played by the
// pretend Claude against the real routes. The tests get the values agents
// send, not ones someone made up; `npm run record` makes a recording.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { pretendClaude } from "./pretend-claude.ts";

type Turns = Parameters<typeof pretendClaude>[0];
export type Recording = { origin: string; agent: string; turns: Turns };

export function recorded(name: string): Recording {
  return JSON.parse(
    readFileSync(join(import.meta.dirname, "recorded", `${name}.json`), "utf8"),
  ) as Recording;
}

// The pretend Claude that plays the recording's turns.
export function replay(name: string) {
  return pretendClaude(recorded(name).turns);
}

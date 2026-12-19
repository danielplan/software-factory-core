// One conversation of the Expert's own, read-only: its guide, its rights and
// a session of its own, asked once and then, when its answer has to be said
// again, resumed. A run that fails (or cannot start) is a result that is not
// ok, never a throw.

import { randomUUID } from "node:crypto";

import type { Claude, RunOptions } from "@software-factory/core";

type Rights = Pick<RunOptions, "readOnly" | "tools" | "deny">;

export function expertRun(
  on: { claude: Claude; project: string },
  how: { rights: Rights; instructions: string; timeLimitMs: number },
) {
  const session = randomUUID();
  return (prompt: string, resume: boolean) =>
    on.claude
      .run({
        agent: "explorer",
        cwd: on.project,
        prompt,
        ...how.rights,
        instructions: how.instructions,
        session: { id: session, resume },
        once: true,
        timeLimitMs: how.timeLimitMs,
        onActivity: () => undefined,
      })
      .catch(() => ({ ok: false as const, text: "" }));
}

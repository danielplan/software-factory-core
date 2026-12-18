// How the factory's helper is asked to work out how to start the app
// (start-setup.ts): one conversation in the prototype's copy, with the start
// guide as its instructions, continued for each new try.

import { randomUUID } from "node:crypto";

import type { Claude } from "@software-factory/core";

import type { StartAsker } from "./start-setup.ts";

const TIME_LIMIT_MS = 60 * 60_000;

export function startAsker(on: {
  claude: Claude;
  folder: string;
  model?: string;
  instructions: string;
}): StartAsker {
  const id = randomUUID();
  return (prompt, resume) =>
    on.claude.run({
      agent: "explorer",
      ...(on.model ? { model: on.model } : {}),
      cwd: on.folder,
      prompt,
      readOnly: false,
      deny: ["Read(**/.env*)"],
      instructions: on.instructions,
      session: { id, resume },
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => undefined,
    });
}

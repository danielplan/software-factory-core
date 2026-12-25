// Sieve's one run: an agent with a goal and its tools, and no fixed steps.
// How it works is its files (sieve-folder.ts); what it may do is its tools
// (sieve-mcp.ts). It reads the product and changes nothing in it. Everything
// it places is saved as it goes, so a run that stops loses nothing.

import { randomUUID } from "node:crypto";

import type { Claude } from "@software-factory/core";

import { localMcp } from "../../local-mcp.ts";
import { Refused } from "../../refused.ts";
import type { SieveDeps } from "./sieve-deps.ts";
import { instructionsOf, sieveFiles } from "./sieve-folder.ts";
import { sieveServer } from "./sieve-mcp.ts";

const TIME_LIMIT_MS = 20 * 60_000;
const ASK = "Go through what waits: the new signals and the new texts.";

export async function runSieve(claude: Claude, deps: SieveDeps): Promise<void> {
  const tools = await localMcp("sieve", () => sieveServer(deps));
  try {
    const result = await claude.run({
      agent: "sorter",
      cwd: deps.project,
      prompt: ASK,
      readOnly: true,
      tools: ["Read", "Grep", "Glob"],
      deny: ["Read(**/.env*)"],
      instructions: instructionsOf(sieveFiles(deps.factory)),
      mcp: tools.mcp,
      session: { id: randomUUID(), resume: false },
      once: true,
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    });
    if (!result.ok && !deps.stopped())
      throw new Refused(
        `Sieve could not go through them: ${result.error ?? "no reason given"}.`,
      );
  } finally {
    await tools.close();
  }
}

// The files Sieve works from (kobble/agent-files.ts): the sieve/ folder of
// the skills, and a project's own in factory/sieve/.

import { join } from "node:path";

import { sieveFolder } from "@software-factory/skills";

import { type AgentFile, agentFiles } from "../../kobble/agent-files.ts";

export { instructionsOf } from "../../kobble/agent-files.ts";

export type SieveFile = AgentFile;

// factory: the project's factory/ folder.
export const sieveFiles = (factory: string): SieveFile[] =>
  agentFiles(sieveFolder, join(factory, "sieve"));

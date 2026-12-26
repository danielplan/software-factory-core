// The team's own files for Doodle and the Expert (our-way.md among them), in
// the usage log: they change how the agents behave, so each exploration says
// which were in use, once and again when they change. What the log has last
// written is kept beside it.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { ownGuideFiles } from "../skill-folder.ts";
import type { UsageLog } from "./usage-log.ts";

const AGENTS = ["doodle", "expert"] as const;

export function noteOwnFiles(
  factory: string,
  usage: UsageLog,
  exploration: string,
): void {
  try {
    const files = AGENTS.flatMap((agent) =>
      ownGuideFiles(factory, agent).map(({ name, text }) => ({
        agent,
        name,
        text,
      })),
    );
    const now = createHash("sha256")
      .update(JSON.stringify(files))
      .digest("hex");
    const mark = `files/${exploration}/own-files.hash`;
    const file = join(usage.folder, mark);
    if (existsSync(file) && readFileSync(file, "utf8") === now) return;
    usage.write(exploration, [{ event: "own-files", files }]);
    usage.keep(mark, now);
  } catch {
    // The log must never stop anyone's work.
  }
}

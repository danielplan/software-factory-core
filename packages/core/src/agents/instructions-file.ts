// A conversation's instructions reach Claude Code through a file, not inside
// the command: an exploration's guide with the product picture is longer
// than Windows lets a command be (32,767 characters, "spawn ENAMETOOLONG").
// The file is named after its text, so the same instructions are written
// once and every turn of the conversation finds them unchanged.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const FOLDER = join(tmpdir(), "software-factory-instructions");

export function instructionsFile(text: string): string {
  const name = createHash("sha256").update(text).digest("hex").slice(0, 32);
  const file = join(FOLDER, `${name}.md`);
  if (existsSync(file)) return file;
  mkdirSync(FOLDER, { recursive: true });
  // Written whole under a passing name first, so a turn that starts at the
  // same moment never reads half of it.
  const passing = `${file}.${process.pid}.tmp`;
  writeFileSync(passing, text);
  renameSync(passing, file);
  return file;
}

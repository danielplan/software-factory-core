// The files kept in an exploration's folder: its board, plan card and
// made-up world, read and written checked against their shape; its plan as
// text; and what a person put on its board.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { z } from "zod";

import {
  KobbleRefused,
  readJson,
  writeAtomically,
  writeText,
} from "./files.ts";
import { BOARD_FILE_NAME } from "./schemas.ts";

// Read as it is now (when it was written in an earlier shape); none while
// missing.
export function readExplorationFile<T>(
  root: string,
  id: string,
  fileName: string,
  schema: z.ZodType<T>,
  now: (data: unknown) => unknown = (data) => data,
): T | null {
  const file = join(root, "explorations", id, fileName);
  if (!existsSync(file)) return null;
  const name = `explorations/${id}/${fileName}`;
  const parsed = schema.safeParse(now(readJson(file, name)));
  if (!parsed.success)
    throw new KobbleRefused(
      `${name} does not fit: ${z.prettifyError(parsed.error)}`,
    );
  return parsed.data;
}

export function saveExplorationFile<T>(
  root: string,
  id: string,
  fileName: string,
  schema: z.ZodType<T>,
  data: T,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new KobbleRefused(
      `${fileName} does not fit: ${z.prettifyError(parsed.error)}`,
    );
  writeAtomically(join(root, "explorations", id, fileName), parsed.data);
  return parsed.data;
}

const PLAN_FILE = "plan.md";

export function readPlanFile(root: string, id: string): string | null {
  const file = join(root, "explorations", id, PLAN_FILE);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}

export function savePlanFile(root: string, id: string, text: string): void {
  writeText(join(root, "explorations", id, PLAN_FILE), text);
}

// The folders of what a person put on a board, and the names kept there.
export type OwnFolder = "pictures" | "files";
const OWN_NAMES: Record<OwnFolder, RegExp> = {
  pictures: /^[\w-]+\.(png|jpe?g|gif|webp)$/,
  files: BOARD_FILE_NAME,
};

export function saveOwnFile(
  root: string,
  id: string,
  folder: OwnFolder,
  name: string,
  bytes: Uint8Array,
): string {
  const file = join(root, "explorations", id, folder, name);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return name;
}

export function findOwnFile(
  root: string,
  id: string,
  folder: OwnFolder,
  name: string,
): string | null {
  if (!OWN_NAMES[folder].test(name)) return null;
  const file = join(root, "explorations", id, folder, name);
  return existsSync(file) ? file : null;
}

// The phone app's settings while the check tries it: every address in them
// points at the copy's own products or nowhere, as for Try it (the example's
// Android address names another port). Expo lets its settings files win over
// what it was started with, so they go in a file of the copy's own, taken
// away afterwards, and only where git leaves that file alone.

import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { type Available, FACTORY_FOLDER, run } from "@software-factory/core";

import { copyParts } from "../builder/copy-servers.ts";
import { phoneSettings } from "../try-it/phone-settings.ts";

const OWN_FILE = ".env.development.local";

const ignored = (copy: string, file: string): Promise<boolean> =>
  run("git", ["-C", copy, "check-ignore", "-q", file]).then(
    () => true,
    () => false,
  );

export async function withSimulatorSettings<T>(
  copy: string,
  available: Available,
  work: () => Promise<T>,
): Promise<T> {
  const root = join(copy, FACTORY_FOLDER);
  const parts = copyParts(copy, available, { standIns: true });
  const apps: typeof parts = [];
  const before: { file: string; held: string | null }[] = [];
  for (const part of parts) {
    if (part.phone !== "expo-go") continue;
    const file = resolve(root, part.folder ?? ".", OWN_FILE);
    if (!(await ignored(copy, file))) continue;
    apps.push(part);
    const held = existsSync(file) ? readFileSync(file, "utf8") : null;
    before.push({ file, held });
  }
  if (before.length === 0) return await work();
  phoneSettings(
    copy,
    [...apps, ...parts.filter((part) => part.phone !== "expo-go")],
    copyParts(copy, available, { written: true }),
    null,
  );
  try {
    return await work();
  } finally {
    for (const { file, held } of before)
      if (held === null) rmSync(file, { force: true });
      else writeFileSync(file, held);
  }
}

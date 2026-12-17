// What a version's run keeps beside its copy of the code
// (`<copy>.run.json`), so it survives the factory starting again: where the
// start command said it runs (FACTORY_URL) and the situation its data was
// made for. Nothing else is kept; what runs is still known only while the
// factory is open.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import type { VersionRun } from "./version-run.ts";

export type KeptRun = { url?: string; situation?: string };

const fileOf = (folder: string) => `${folder}.run.json`;

// What was kept; nothing when none was, or it cannot be read.
export function keptRun(folder: string): KeptRun {
  try {
    const file = fileOf(folder);
    if (!existsSync(file)) return {};
    const kept: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (typeof kept !== "object" || kept === null) return {};
    const { url, situation } = kept as Record<string, unknown>;
    return {
      ...(typeof url === "string" ? { url } : {}),
      ...(typeof situation === "string" ? { situation } : {}),
    };
  } catch {
    return {};
  }
}

// Keeps `now` in place of what was kept, when it differs.
export function keepRun(folder: string, now: KeptRun): void {
  const before = keptRun(folder);
  if (before.url === now.url && before.situation === now.situation) return;
  try {
    mkdirSync(dirname(folder), { recursive: true });
    writeFileSync(fileOf(folder), `${JSON.stringify(now)}\n`);
  } catch {
    // Not kept: the next start begins from the start command.
  }
}

// A version not seen since the factory started, with the situation it was
// last in.
export function rememberedRun(
  folder: string | null,
  run: VersionRun,
): VersionRun {
  const { situation } = folder ? keptRun(folder) : {};
  return situation ? { ...run, situation } : run;
}

// Keeps where a running version is and the situation it shows. A version
// that is starting keeps the address it had: the factory that starts again
// asks for it to take the version up again, and the start that follows says
// its own.
// Only a change of what is kept touches the file, not each line printed.
export function keepVersion(
  folder: string | null,
  before: VersionRun,
  run: VersionRun,
): void {
  if (!folder) return;
  if (
    before.state === run.state &&
    before.url === run.url &&
    before.situation === run.situation
  )
    return;
  let url: string | undefined;
  if (run.state === "running") url = run.url ?? undefined;
  else if (run.state === "starting") ({ url } = keptRun(folder));
  keepRun(folder, {
    ...(url ? { url } : {}),
    ...(run.situation ? { situation: run.situation } : {}),
  });
}

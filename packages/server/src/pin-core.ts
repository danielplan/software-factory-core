// The core pinned in the project: its package.json names
// this core's release (software-factory, from the core's repository), so
// everyone with the project runs the same factory after npm install, with
// npx software-factory. A project without a package.json is left alone.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { CORE_VERSION, releaseOf } from "@software-factory/core";

export const CORE_PACKAGE = "software-factory";

// True when the pin changed. It is pinned in every section of package.json
// that names it (a project may keep it optional, so npm install still works
// for someone who cannot reach the core's repository, and in
// devDependencies too): one left behind would keep installing the old
// release. A project that names it nowhere gets it in devDependencies.
export function pinCore(project: string, version = CORE_VERSION): boolean {
  const file = join(project, "package.json");
  if (!existsSync(file)) return false;
  const text = readFileSync(file, "utf8");
  const data = JSON.parse(text) as Record<
    string,
    Record<string, string> | undefined
  >;
  const named = DEPENDENCY_SECTIONS.filter(
    (section) => data[section]?.[CORE_PACKAGE] !== undefined,
  );
  const sections = named.length > 0 ? named : ["devDependencies"];
  const wanted = releaseOf(version);
  if (sections.every((section) => data[section]?.[CORE_PACKAGE] === wanted))
    return false;
  const pinned = { ...data };
  for (const section of sections)
    pinned[section] = { ...data[section], [CORE_PACKAGE]: wanted };
  // Written with the indentation the file already has.
  const indent = /\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
  writeFileSync(file, `${JSON.stringify(pinned, null, indent)}\n`);
  return true;
}

const DEPENDENCY_SECTIONS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
];

// The core taken out of package-lock.json, so the next npm install fetches
// the release package.json pins. Left in, npm keeps the commit the lock
// names for a git dependency even when the pin moved to another release,
// and the old Kobble stays installed. True when the lock named it.
export function forgetLockedCore(project: string): boolean {
  const file = join(project, "package-lock.json");
  if (!existsSync(file)) return false;
  const text = readFileSync(file, "utf8");
  const lock = JSON.parse(text) as { packages?: Record<string, unknown> };
  const own = `node_modules/${CORE_PACKAGE}`;
  const locked = Object.keys(lock.packages ?? {}).filter(
    (key) => key === own || key.startsWith(`${own}/`),
  );
  if (locked.length === 0) return false;
  for (const key of locked) Reflect.deleteProperty(lock.packages ?? {}, key);
  const indent = /\n([ \t]+)"/.exec(text)?.[1] ?? "  ";
  writeFileSync(file, `${JSON.stringify(lock, null, indent)}\n`);
  return true;
}

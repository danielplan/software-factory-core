// Where the pictures of a thing's try-out are kept (try-out.ts is the shape
// of a result). Apart from it because it reads the disk: the page imports the
// shape, and the page has no disk.

import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

// Where the pictures of a thing's try-out are kept: beside the signals, on
// this computer (kobble/signals/ is out of git). `root` is the store's.
export function tryOutShots(root: string, group: string): string {
  if (!/^G-\d+$/.test(group))
    throw new Error(`“${group}” cannot name a thing.`);
  const folder = join(root, "signals", "tryouts", group);
  mkdirSync(folder, { recursive: true });
  return folder;
}

// One of those pictures; none when there is no such file.
export function tryOutShotFile(
  root: string,
  group: string,
  name: string,
): string | null {
  if (!/^G-\d+$/.test(group) || !/^[\w-]+\.(png|jpe?g)$/.test(name))
    return null;
  const file = join(root, "signals", "tryouts", group, name);
  return existsSync(file) ? file : null;
}

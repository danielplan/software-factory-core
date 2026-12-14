// Makes Kobble's own environment (examples/acme, decision 0083) a project in
// a folder: its products made whole from their kits' starters, its board on
// this computer, the builder switched off (Acme's cards are made up: nothing
// should build them unless the owner says so on the Factory page).
//
//   node --experimental-strip-types scripts/make-environment.ts <folder>
//
// Used by `npm run acme`, which starts Kobble on it.

import { rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { makeEnvironment } from "../packages/server/src/environment/make.ts";
import { openEnvironment } from "../packages/server/src/environment/open.ts";
import { rememberBuilder } from "../packages/server/src/extensions/factory/builder/builder-switch.ts";
import { copiesFolder } from "../packages/server/src/extensions/factory/builder/connect-work.ts";

const into = process.argv[2];
if (!into) {
  process.stderr.write("Usage: make-environment.ts <folder>\n");
  process.exit(2);
}
const folder = resolve(into);
const demo = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "examples",
  "acme",
);
rmSync(folder, { recursive: true, force: true });
makeEnvironment(demo, folder);
await openEnvironment(folder);
rememberBuilder(copiesFolder(folder), false);
process.stdout.write(`${folder}\n`);

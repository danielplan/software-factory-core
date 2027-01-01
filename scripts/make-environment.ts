// Makes Kobble's own environment (examples/acme, decision 0083) a project in
// a folder: its products made whole from their kits' starters, the skills and
// guides every real project has (so a card built here can follow the
// factory's guide to its end), its board on
// this computer, the builder switched off (Acme's cards are made up: nothing
// should build them unless the owner says so on the Factory page). It is
// marked as a demo, so `npm run demo:case` sets up cases only there. In it
// and in its copies, `npx software-factory` runs the code of this checkout.
//
//   node --experimental-strip-types scripts/make-environment.ts <folder>
//
// Used by `npm run acme`, which starts Kobble on it.

import { appendFileSync, mkdirSync, symlinkSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { installSkills } from "../packages/server/src/install-skills.ts";
import { makeEnvironment } from "../packages/server/src/app/environment/make.ts";
import { openEnvironment } from "../packages/server/src/app/environment/open.ts";
import { rememberBuilder } from "../packages/server/src/extensions/factory/builder/builder-switch.ts";
import { copiesFolder } from "../packages/server/src/extensions/factory/builder/work-for.ts";
import { homeOf } from "../packages/server/src/prototypes/copies.ts";
import { addTill, markDemo } from "./demo-case/demo.ts";
import { moveAside } from "./demo-case/old-demo.ts";
import { addRuns } from "./demo-case/runs.ts";

const into = process.argv[2];
if (!into) {
  process.stderr.write("Usage: make-environment.ts <folder>\n");
  process.exit(2);
}
const folder = resolve(into);
const checkout = join(dirname(fileURLToPath(import.meta.url)), "..");
const demo = join(checkout, "examples", "acme");
// The project and what lives next to it (its prototypes' copies, the
// builder's): a copy left from an earlier make belongs to a project that is gone.
// Moved aside, not deleted: the start command deletes them in the background.
moveAside([folder, homeOf(folder), copiesFolder(folder)]);
makeEnvironment(demo, folder);
// Before the first commit, so the builder's copies have them as a real
// project's do.
installSkills(folder);
// The product the cases of `npm run demo:case` change.
addTill(folder);
await openEnvironment(folder);
markDemo(folder);
rememberBuilder(copiesFolder(folder), false);
addRuns(copiesFolder(folder));
linkCommand();
process.stdout.write(`${folder}\n`);

// The demo names no Kobble of its own, so `npx software-factory` would run
// whatever this computer has, often an old release. `npx` looks for the
// command upwards from where it runs: in the project, the builder's copies
// and the prototypes' copies.
function linkCommand(): void {
  const command = join(
    checkout,
    "packages",
    "server",
    "bin",
    "software-factory.ts",
  );
  for (const into of [folder, copiesFolder(folder), homeOf(folder)]) {
    const bin = join(into, "node_modules", ".bin");
    mkdirSync(bin, { recursive: true });
    symlinkSync(command, join(bin, "software-factory"));
  }
  // Never committed, never a change: the copies share this list.
  appendFileSync(join(folder, ".git", "info", "exclude"), "node_modules/\n");
}

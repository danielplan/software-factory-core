// Kobble's server as a product of Kobble's own factory (packages/server's
// product.json): this copy's server on a fresh demo project (Kobble's
// own environment, made from examples/acme next to the repository),
// on port 4300 (or PORT: a working copy's own, so copies checked at the
// same time never share one), where the page's dev server sends its /api
// requests. With KOBBLE_STAND_IN_BOARD set (the stand-in packages/server's
// product.json declares, switched on only for the feature check) its board
// also has cards paused for each reason
// (kobble-demo-board.ts).

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { markDemo } from "./demo-case/demo.ts";
import { pretendEnv } from "./demo-case/pretend.ts";

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const folder = `${repo}-demo-server`;

const home = process.env.SOFTWARE_FACTORY_HOME ?? `${repo}-demo-home`;
process.env.SOFTWARE_FACTORY_HOME = home;
// The demo only tries Kobble: its feedback board is made up, on this
// computer, so nothing sent there reaches the real one.
process.env.KOBBLE_TRIAL = "1";

const fixture = process.env.FACTORY_CHECK_FIXTURE;
const marker = join(home, ".check-fixture");
const preserve =
  fixture &&
  existsSync(marker) &&
  existsSync(join(home, "projects.json")) &&
  readFileSync(marker, "utf8") === fixture;
// The demo is made afresh at each start, so what was written into it by hand is
// gone: write it between the seeding and the server. Only a check's restart
// (FACTORY_CHECK_FIXTURE) keeps it, so a change to the seeding scripts shows
// there only once they are run on the demo project by hand.
if (!preserve) {
  seedDemo();
  if (fixture) writeFileSync(marker, fixture);
}

function seedDemo() {
  // The demo project is Kobble's own environment (examples/acme made a project
  // next to the repository, so the example stays untouched).
  const made = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      join(repo, "scripts", "make-environment.ts"),
      folder,
    ],
    { cwd: repo, stdio: "inherit" },
  );
  if (made.status !== 0) process.exit(made.status ?? 1);

  // Kobble serves several projects, so the demo has three: Acme (the one it
  // opens), a second made-up project with a board of its own, and one that is
  // stopped, a folder with no factory yet. Its list lives in a home folder of
  // the demo's own: the owner's list of projects is never touched.
  const portal = `${repo}-demo-server-portal`;
  const notes = `${repo}-demo-server-notes`;
  const portalMade = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      join(repo, "scripts", "make-environment.ts"),
      portal,
    ],
    { cwd: repo, stdio: "inherit" },
  );
  if (portalMade.status !== 0) process.exit(portalMade.status ?? 1);
  const company = join(portal, "factory", "factory.json");
  const renamed = {
    ...JSON.parse(readFileSync(company, "utf8")),
    name: "Portal",
  };
  writeFileSync(company, `${JSON.stringify(renamed, null, 2)}\n`);
  mkdirSync(notes, { recursive: true });
  mkdirSync(home, { recursive: true });
  writeFileSync(
    join(home, "projects.json"),
    `${JSON.stringify(
      {
        projects: [
          { id: "acme", name: "Acme", folder, color: "indigo" },
          { id: "portal", name: "Portal", folder: portal, color: "emerald" },
          {
            id: "notes",
            name: "Notes",
            folder: notes,
            color: "amber",
            stopped: true,
          },
        ],
      },
      null,
      2,
    )}\n`,
  );

  if (process.env.KOBBLE_STAND_IN_BOARD) {
    const seeded = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        "--disable-warning=ExperimentalWarning",
        join(repo, "scripts", "kobble-demo-board.ts"),
        folder,
      ],
      { cwd: repo, stdio: "inherit" },
    );
    if (seeded.status !== 0) process.exit(seeded.status ?? 1);
  }
}

// Where this demo answers, so `npm run demo:case` can have a new card shown
// at once.
markDemo(folder, {
  url: `http://127.0.0.1:${process.env.PORT ?? "4300"}/`,
  project: "acme",
});

const server = spawn(
  process.execPath,
  [
    "--experimental-strip-types",
    "--disable-warning=ExperimentalWarning",
    join(repo, "packages", "server", "bin", "software-factory.ts"),
    folder,
    "--port",
    process.env.PORT ?? "4300",
    "--no-open",
  ],
  {
    cwd: repo,
    stdio: "inherit",
    // The failures `npm run demo:case` pretends.
    env: { ...process.env, ...pretendEnv(folder) },
  },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));

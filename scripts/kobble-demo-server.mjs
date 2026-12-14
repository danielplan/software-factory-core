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
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = dirname(dirname(fileURLToPath(import.meta.url)));
const folder = `${repo}-demo-server`;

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
  { cwd: repo, stdio: "inherit" },
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));

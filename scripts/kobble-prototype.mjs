// Kobble's prototype start command (factory/factory.json), run in the
// prototype's own copy of the core: that copy's server on the environment
// (a fresh project made from examples/acme, next to the copy), and Vite serving the
// copy's page with its data requests sent to that server, so every change
// the kobold makes shows within a second. Prints FACTORY_URL=… once the
// page answers; runs until the factory stops it.

import { spawn, spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const copy = process.env.FACTORY_COPY ?? process.cwd();

// The packages: the factory cloned the project's into the copy already;
// brought up to the copy's own lock file when they are not installed from
// it yet: the project's checkout can be older than the copy, and a package
// the copy needs would be missing.
function packages() {
  const lock = readFileSync(join(copy, "package-lock.json"), "utf8");
  const installed = join(copy, "node_modules", ".prototype-lock.json");
  if (existsSync(installed) && readFileSync(installed, "utf8") === lock) return;
  const done = spawnSync(
    "npm",
    ["install", "--prefer-offline", "--no-audit", "--no-fund"],
    { cwd: copy, stdio: "inherit" },
  );
  if (done.status === 0) writeFileSync(installed, lock);
}

function freePort() {
  return new Promise((done, fail) => {
    const server = createServer();
    server.on("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}

// Whether nothing listens on the port.
function isFree(port) {
  return new Promise((done) => {
    const server = createServer();
    server.on("error", () => done(false));
    server.listen(port, "127.0.0.1", () => server.close(() => done(true)));
  });
}

// The version's port kept beside its copy, so a start again comes up at the
// same address: its card, its phone link and anything open on it stay true.
// A port someone else took meanwhile is replaced.
async function ports() {
  const file = `${copy}.ports.json`;
  let kept = 0;
  try {
    kept = Number(JSON.parse(readFileSync(file, "utf8")).page);
  } catch {
    // None yet.
  }
  const page = kept > 0 && (await isFree(kept)) ? kept : await freePort();
  writeFileSync(file, JSON.stringify({ page }));
  return page;
}

// A fresh environment each start: Kobble's own (examples/acme) made a
// project, with its board (scripts/make-environment.ts), next to the copy.
// A copy cut before that script existed (a version made on an older main
// keeps its code until it is brought up to date) is made the older way: its
// own examples/acme copied, as that copy's server expects it. The command
// runs from the project's folder, so it must work with a copy of any age.
function demo() {
  const folder = `${copy}-demo`;
  const maker = join(copy, "scripts", "make-environment.ts");
  if (existsSync(maker)) madeBy(maker, folder);
  else madeTheOlderWay(folder);
  return folder;
}

function madeBy(maker, folder) {
  const made = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      maker,
      folder,
    ],
    { cwd: copy, stdio: "inherit" },
  );
  if (made.status !== 0) throw new Error("The environment was not made.");
}

function madeTheOlderWay(folder) {
  rmSync(folder, { recursive: true, force: true });
  cpSync(join(copy, "examples", "acme"), folder, { recursive: true });
  // Before launch: no signals yet, so the page starts empty.
  rmSync(join(folder, "factory", "kobble", "signals"), {
    recursive: true,
    force: true,
  });
  for (const args of [
    ["init", "-q", "-b", "main"],
    ["add", "-A"],
    [
      "-c",
      "user.name=Kobble",
      "-c",
      "user.email=kobble@localhost",
      "commit",
      "-qm",
      "Demo",
    ],
  ])
    spawnSync("git", args, { cwd: folder });
}

async function answers(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

// The prototype's Kobble is its own: a fresh home, so its list holds only the
// demo, and nothing the running Kobble tells its own processes. With the
// owner's home it built the owner's real cards in the same copies. It is only
// a trial, so what it sends as feedback stays on a made-up board. A copy made
// before there was one gets a GitHub sign-in that cannot work, so its sending
// is refused and never reaches the real board.
function ownEnv() {
  const home = `${copy}-home`;
  rmSync(home, { recursive: true, force: true });
  const told = Object.entries(process.env).filter(
    ([name]) => !name.startsWith("SOFTWARE_FACTORY_"),
  );
  return {
    ...Object.fromEntries(told),
    SOFTWARE_FACTORY_HOME: home,
    KOBBLE_TRIAL: "1",
    ...(existsSync(join(copy, "packages/server/src/feedback/trial-board.ts"))
      ? {}
      : { GH_TOKEN: "kobble-trial-no-sign-in" }),
  };
}

packages();
const folder = demo();
const port = await ports();
// The failures `npm run demo:case` pretends, where the copy has them.
const pretending = join(copy, "scripts", "demo-case", "pretend.ts");
const pretendEnv = existsSync(pretending)
  ? (await import(pathToFileURL(pretending).href)).pretendEnv(folder)
  : {};
// Where this demo answers, so `npm run demo:case` can have a new card shown
// at once; a copy made before there were cases has no mark to write.
const marking = join(copy, "scripts", "demo-case", "demo.ts");
if (existsSync(marking)) {
  const { markDemo } = await import(pathToFileURL(marking).href);
  markDemo(folder, { url: `http://127.0.0.1:${port}/` });
}
const children = [
  // One process at one address: the server, with the page served from its
  // sources inside it (KOBBLE_DEV_PAGE, packages/server/src/app/dev-page.ts).
  // Dev mode: the server starts again by itself when the kobold changes one
  // of its files, and the page reloads by itself.
  spawn(
    "node",
    [
      "--watch",
      "--watch-preserve-output",
      join(copy, "packages/server/bin/software-factory.ts"),
      folder,
      "--port",
      String(port),
      "--no-open",
    ],
    {
      stdio: "inherit",
      env: {
        ...ownEnv(),
        ...pretendEnv,
        KOBBLE_DEV_PAGE: join(copy, "packages/dashboard"),
      },
    },
  ),
];
const stop = () => {
  for (const child of children) child.kill("SIGTERM");
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
for (const child of children) child.on("exit", stop);
const url = `http://127.0.0.1:${port}/`;
const until = Date.now() + 120_000;
while (!(await answers(`${url}api/kobble/signals`)) || !(await answers(url))) {
  if (Date.now() > until)
    throw new Error(`The prototype did not answer on ${url}.`);
  await new Promise((done) => setTimeout(done, 500));
}
// Its backend is this same program: a new request is built in the copy and
// marked in its prototype-mocks folder, the rest answers for real.
console.log(`FACTORY_BACKEND_URL=${url}`);
console.log(`FACTORY_URL=${url}#signals`);

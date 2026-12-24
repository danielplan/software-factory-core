import { spawnSync } from "node:child_process";
import { setDefaultResultOrder } from "node:dns";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";

import { holdPlaces } from "./test-ports.ts";

// The tests' servers listen on 127.0.0.1 and are asked for as `localhost`,
// which may also mean ::1, where another program can hold the same port
// number: try IPv4 first, so a test never talks to a stranger.
setDefaultResultOrder("ipv4first");

// Loaded before every test (`--import`). The tests make their own git
// repositories in temporary folders. When git itself runs the tests (a hook
// on commit or push), it sets variables that point at the real repository;
// a test's git command would inherit them and act on the real repository
// instead of its own (in a linked worktree this once made the fixtures commit
// and push to the real one). The tests never use these, so they go.
for (const name of [
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_COMMON_DIR",
  "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  "GIT_PREFIX",
])
  delete process.env[name];

// A factory server listens on 127.0.0.1 and gives its address as
// "localhost", which this computer may resolve to ::1 first. Another program
// there on the same port number (a kobold's browser, say) would answer in the
// server's place, so the tests ask 127.0.0.1 first.
setDefaultResultOrder("ipv4first");

// The copies the tests make take their places (copy-env.ts) in a folder of
// this run's own, removed at the end, never in the computer's: those copies
// stay in the temporary folder and would hold every place a real factory
// on this computer needs.
const places = mkdtempSync(join(tmpdir(), "kobble-copy-places-test-"));
process.env.KOBBLE_COPY_PLACES = places;
// Each test process has places of its own in it, so test files running side
// by side never give two copies the same ports.
await holdPlaces(places);
after(() => {
  rmSync(places, { recursive: true, force: true });
});

// The tests make small copies of made-up projects, and never depend on how
// full this computer's disk is: Kobble takes this as the free space
// (disk-room.ts). Below its 10 GB, every test that makes a copy failed. A test
// of the room rule gives its own figure.
process.env.KOBBLE_FREE_BYTES = String(100 * 1024 ** 3);

// What main said to a check (builder/main-result.ts) is kept in a folder of
// this run's own too, so a test never reads or leaves an answer in the
// computer's.
const mainChecks = mkdtempSync(join(tmpdir(), "kobble-main-checks-test-"));
process.env.KOBBLE_MAIN_CHECKS = mainChecks;
after(() => {
  rmSync(mainChecks, { recursive: true, force: true });
});

// The one-at-a-time turn for checks (builder/checks-turn.ts) is a file of
// this run's own too: when the factory runs these tests as a card's check it
// holds the computer's turn, and a test that runs checks would wait for it
// until its time limit.
const turnFolder = mkdtempSync(join(tmpdir(), "kobble-checks-turn-test-"));
process.env.KOBBLE_CHECKS_TURN = join(turnFolder, "turn");
after(() => {
  rmSync(turnFolder, { recursive: true, force: true });
});

// Kobble's home folder (its list of projects, what is set once for every
// project) is a folder of this run's own too: a test never reads or changes
// the computer's.
const home = mkdtempSync(join(tmpdir(), "kobble-home-test-"));
process.env.SOFTWARE_FACTORY_HOME = home;
after(() => {
  rmSync(home, { recursive: true, force: true });
});

// A test that starts programs stops them, also when it fails: programs left
// running in a test factory's folder (`setup-<this run>-…`, test/stage.ts)
// pile up across runs, each holding a port. At the end of the run, any still
// there are stopped and the run fails, naming them.
after(async () => {
  if (process.platform === "win32") return;
  const left = await leftRunning();
  if (left.length === 0) return;
  for (const { pid } of left) {
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // Already gone.
    }
  }
  throw new Error(
    `The tests left programs running in their folders:\n${left
      .map(({ pid, folder }) => `${String(pid)} in ${folder}`)
      .join("\n")}`,
  );
});

// The programs whose folder is in one of this run's test factories, after
// a moment for the ones being stopped to end.
async function leftRunning() {
  const mark = join(realpathSync(tmpdir()), `setup-${String(process.pid)}-`);
  for (let tries = 0; ; tries++) {
    const found = programsIn(mark);
    if (found.length === 0 || tries >= 6) return found;
    await new Promise((done) => setTimeout(done, 250));
  }
}

function programsIn(mark) {
  const out =
    spawnSync(
      "lsof",
      ["-a", "-d", "cwd", "-Fn", "-u", String(process.getuid())],
      {
        encoding: "utf8",
      },
    ).stdout ?? "";
  const found = [];
  let pid = 0;
  for (const line of out.split("\n")) {
    if (line.startsWith("p")) pid = Number(line.slice(1));
    else if (
      line.startsWith("n") &&
      line.slice(1).startsWith(mark) &&
      pid !== process.pid
    )
      found.push({ pid, folder: line.slice(1) });
  }
  return found;
}

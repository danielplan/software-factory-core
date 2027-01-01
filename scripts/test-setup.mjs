import { setDefaultResultOrder } from "node:dns";
import {
  appendFileSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";

import {
  coresFolder,
  GOES_FIRST,
  takeCore,
} from "../packages/core/src/products/cores.ts";
import { runBehind } from "../packages/core/src/run-behind.ts";
import { lookedUp } from "../packages/server/src/program-folders.ts";
import { holdPlaces } from "./test-ports.ts";
import { keepTempOutsideFactories } from "./test-temp.ts";

// Loaded before every test (`--import`): what each test process gets of its own.

// The tests give way to the person at the computer.
runBehind(process.pid);
// The tests' servers listen on 127.0.0.1 and are asked for as `localhost`,
// which may also mean ::1, where another program (a kobold's browser, say)
// can hold the same port number and answer in the server's place: try IPv4
// first, so a test never talks to a stranger.
setDefaultResultOrder("ipv4first");
// `localhost` is two addresses, and Node gives each only 250 ms to connect. A
// test process on a busy computer can stall that long by itself, and then
// gives up on a server that is there ("fetch failed", ETIMEDOUT). On this
// computer an address nothing listens on is refused at once, so waiting longer
// costs nothing.
setDefaultAutoSelectFamilyAttemptTimeout(30_000);

// Each test process has one temporary folder of its own (the full run starts
// one for each test file), and everything its tests and the programs they
// start make goes in it: they all ask for the temporary folder (os.tmpdir()),
// which these settings name. It is deleted when the process ends. A run that
// was killed leaves its folders, and a later run deletes them. The name is
// short, because the path of a socket has a length limit on macOS. It is never
// inside a project with a factory (test-temp.ts).
const computer = keepTempOutsideFactories();
// One of the computer's cores for as long as this test file runs, so every
// run on this computer together stays within them (core: cores.ts). Only in
// a test file's own process, and not in one a test itself starts, which
// would wait for the core its parent holds. The tests of cards being merged go
// first (KOBBLE_GOES_FIRST).
const computerCores = (process.env.KOBBLE_TEST_COMPUTER_CORES ??=
  coresFolder());
if (process.env.NODE_TEST_CONTEXT && !process.env.KOBBLE_TEST_CORE) {
  const first = process.env[GOES_FIRST] === "1";
  const giveBack = await takeCore(computerCores, { first });
  process.env.KOBBLE_TEST_CORE = "1";
  process.on("exit", giveBack);
}
// This process has its core: its tests do not see that their run goes first.
if (process.env.NODE_TEST_CONTEXT) delete process.env[GOES_FIRST];
const RUN_FOLDER = /^kobtest-(\d+)-\w{6}$/;
const runFolder = mkdtempSync(
  join(computer, `kobtest-${String(process.pid)}-`),
);
for (const name of ["TMPDIR", "TEMP", "TMP"]) process.env[name] = runFolder;
// A real browser's sockets are the exception: inside the run folder their
// paths are too long for macOS, so they stay in the computer's own, or where
// the caller already keeps them: in a builder step the temporary folder is the
// step's own (step-temp.ts), itself too long for them.
process.env.PWTEST_SOCKETS_DIR ??= computer;
// At the very end, after every `after` below, also when one of them failed or
// `--test-force-exit` ends the run.
process.on("exit", () => {
  remove(runFolder);
});
for (const entry of readdirSync(computer, { withFileTypes: true })) {
  const pid = RUN_FOLDER.exec(entry.name)?.[1];
  if (pid && entry.isDirectory() && !isGoing(Number(pid)))
    remove(join(computer, entry.name));
}

function isGoing(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // Another user's program answers "not allowed": it is going.
    return error.code !== "ESRCH";
  }
}

// A folder that cannot be removed never fails the run: a later run tries again.
function remove(folder) {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  } catch (error) {
    console.warn(`The tests could not remove ${folder}: ${error.message}`);
  }
}

// The tests make their own git repositories in temporary folders. When git itself runs the tests (a hook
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

// The copies the tests make take their places (copy-env.ts) in a folder of
// this run's own, never in the computer's: those copies stay in the temporary
// folder and would hold every place a real factory on this computer needs.
// Each test process has places of its own in it, so test files running side
// by side never give two copies the same ports. A run that a test starts
// (one-test-file.test.ts) works in that test's places: it is waited for, and a
// busy computer may have no other places free until the test gives up.
if (!process.env.KOBBLE_TEST_PLACES) {
  const places = mkdtempSync(join(tmpdir(), "kobble-copy-places-test-"));
  await holdPlaces(places);
  process.env.KOBBLE_TEST_PLACES = places;
}
process.env.KOBBLE_COPY_PLACES = process.env.KOBBLE_TEST_PLACES;

// Every other mark of a run (core: cores.ts) is in a folder of this run's
// own: a test never holds back the computer's other runs.
process.env.KOBBLE_CORES_FOLDER = mkdtempSync(
  join(tmpdir(), "kobble-cores-test-"),
);

// The tests make small copies of made-up projects, and never depend on how
// full this computer's disk is: Kobble takes this as the free space
// (disk-room.ts). Below its 10 GB, every test that makes a copy failed. A test
// of the room rule gives its own figure.
process.env.KOBBLE_FREE_BYTES = String(100 * 1024 ** 3);

// No newer Kobble is out for a Kobble a test starts, whatever GitHub has: right
// after a release it found that one and began to upgrade itself in the test's
// factory, and tests of any older branch failed. A test of releases gives its
// own tags, a space between them.
process.env.KOBBLE_RELEASE_TAGS = "";

// What main said to a check (builder/main-result.ts) is kept in a folder of
// this run's own too, so a test never reads or leaves an answer in the
// computer's.
process.env.KOBBLE_MAIN_CHECKS = mkdtempSync(
  join(tmpdir(), "kobble-main-checks-test-"),
);

// A test run from a trial (a copy, the demo) still tests a normal factory;
// a test of the trial sets it itself.
delete process.env.KOBBLE_TRIAL;
// The same for a copy's stand-in board, switched on where a card is built.
delete process.env.KOBBLE_STAND_IN_BOARD;

// Kobble's home folder (its list of projects, what is set once for every
// project) is a folder of this run's own too: a test never reads or changes
// the computer's.
process.env.SOFTWARE_FACTORY_HOME = mkdtempSync(
  join(tmpdir(), "kobble-home-test-"),
);

// Where the run script reads what was left running (test-verdict.ts): only it
// sees that the run fails, as Node's own result may be a pass. Taken out of
// the settings, so a test run that a test starts never writes in this one's.
const leftNote = process.env.KOBBLE_TEST_LEFT;
delete process.env.KOBBLE_TEST_LEFT;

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
  const said = `The tests left programs running in their folders:\n${left
    .map(({ pid, folder }) => `${String(pid)} in ${folder}`)
    .join("\n")}`;
  if (leftNote) appendFileSync(leftNote, `${said}\n`);
  throw new Error(said);
});

// The programs whose folder is in one of this run's test factories, after
// a moment for the ones being stopped to end.
async function leftRunning() {
  const name = `setup-${String(process.pid)}-`;
  // Most test files make no such factory, and looking is slow on a Mac.
  if (!readdirSync(tmpdir()).some((one) => one.startsWith(name))) return [];
  const mark = join(realpathSync(tmpdir()), name);
  for (let tries = 0; ; tries++) {
    const found = (await lookedUp()).filter(
      ({ pid, folder }) => pid !== process.pid && folder.startsWith(mark),
    );
    if (found.length === 0 || tries >= 6) return found;
    await new Promise((done) => setTimeout(done, 250));
  }
}

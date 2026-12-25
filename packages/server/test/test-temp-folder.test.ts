import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, sep } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { normalTemps } from "../../../scripts/test-temp.ts";

// Each test process has one temporary folder of its own (scripts/test-setup.mjs):
// tried with real test runs, for which a new folder stands in for the
// computer's temporary folder.

const SETUP = fileURLToPath(
  new URL("../../../scripts/test-setup.mjs", import.meta.url),
);

// A stand-in for the computer's temporary folder, holding somebody else's
// things, and the settings of a test run that takes it for the computer's.
function standIn(temp = mkdtempSync(join(tmpdir(), "c-"))) {
  const theirs = ["kobtest-notes", "somebody-else"];
  for (const name of theirs) mkdirSync(join(temp, name), { recursive: true });
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    TMPDIR: temp,
    TEMP: temp,
    TMP: temp,
  };
  // Set by a run that starts each file as a program of its own.
  delete env.NODE_TEST_CONTEXT;
  return { temp, theirs, env };
}

// A stand-in and a test file whose one test makes a folder, then does `then`.
function computer(then: string, shared?: string) {
  const { temp, theirs, env } = standIn(shared);
  const file = join(mkdtempSync(join(tmpdir(), "f-")), "one.test.mjs");
  writeFileSync(
    file,
    `import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
test("one", async () => {
  const made = mkdtempSync(join(tmpdir(), "made-"));
  const child = spawnSync(process.execPath, ["-p", "require('node:os').tmpdir()"], { encoding: "utf8" });
  console.log("MADE " + made);
  console.log("CHILD " + child.stdout.trim());
  ${then}
});
`,
  );
  const args = [
    "--test-isolation=none",
    "--test-force-exit",
    "--import",
    SETUP,
    "--test",
    file,
  ];
  return {
    temp,
    theirs,
    run: () => spawnSync(process.execPath, args, { env, encoding: "utf8" }),
    start: () => spawn(process.execPath, args, { env }),
  };
}

const left = (temp: string) =>
  readdirSync(temp).sort((a, b) => a.localeCompare(b));

// A run that stays until it is killed, once it has said where its folder is.
async function running(t: TestContext, stays: ReturnType<typeof computer>) {
  const run = stays.start();
  const ended = new Promise((done) => run.once("exit", done));
  const kill = async () => {
    run.kill("SIGKILL");
    await ended;
  };
  t.after(kill);
  let said = "";
  await new Promise<void>((done, failed) => {
    run.stdout.on("data", (text) => {
      said += String(text);
      if (/^CHILD .+\n/m.test(said)) done();
    });
    run.once("exit", () => {
      failed(new Error(`The run ended:\n${said}`));
    });
  });
  return { made: /^MADE (.+)$/m.exec(said)?.[1] ?? "", kill };
}

const STAYS = "await new Promise((done) => setTimeout(done, 100_000));";

for (const [how, then, status] of [
  ["passes", "", 0],
  ["fails", "throw new Error('no');", 1],
] as const)
  test(`a run that ${how} leaves nothing behind`, () => {
    const { temp, theirs, run } = computer(then);
    const ran = run();
    assert.equal(ran.status, status, ran.stdout);
    const made = /^MADE (.+)$/m.exec(ran.stdout)?.[1] ?? "";
    const child = /^CHILD (.+)$/m.exec(ran.stdout)?.[1] ?? "";
    assert.ok(made.startsWith(join(child, "made-")), ran.stdout);
    assert.match(child.slice(temp.length + 1), /^kobtest-\d+-\w{6}$/);
    assert.deepEqual(left(temp), theirs);
  });

test(
  "a run that left programs running names them and leaves nothing",
  { skip: process.platform === "win32" },
  () => {
    const { temp, theirs, run } = computer(
      `const home = mkdtempSync(join(tmpdir(), "setup-" + process.pid + "-"));
  spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { cwd: home, stdio: "ignore", detached: true }).unref();`,
    );
    // Judged by what it prints: the run's exit code stays 0.
    const ran = run();
    assert.match(ran.stdout, /left programs running/);
    assert.deepEqual(left(temp), theirs);
  },
);

test("the next run removes a killed run's folder, not a running one's", async (t) => {
  const stays = computer(STAYS);
  // Another run with the same temporary folder.
  const next = computer("", stays.temp);
  const first = await running(t, stays);
  assert.equal(next.run().status, 0);
  assert.ok(existsSync(first.made), "the running run keeps its folder");
  await first.kill();
  assert.ok(existsSync(first.made), "a killed run leaves its folder");
  assert.equal(left(stays.temp).length, stays.theirs.length + 1);
  assert.equal(next.run().status, 0);
  assert.deepEqual(left(stays.temp), stays.theirs);
});

// The full run starts each test file as a program of its own, each loading
// the setup: each has a folder of its own, beside the others.
test("test files run side by side each remove their own folder", () => {
  const { temp, theirs, env } = standIn();
  const files = mkdtempSync(join(tmpdir(), "s-"));
  for (const name of ["a.test.mjs", "b.test.mjs"])
    writeFileSync(
      join(files, name),
      `import { tmpdir } from "node:os";
import { test } from "node:test";
test("one", () => {
  console.log("TEMP " + tmpdir());
});
`,
    );
  const ran = spawnSync(
    process.execPath,
    ["--import", SETUP, "--test", join(files, "*.test.mjs")],
    { env, encoding: "utf8" },
  );
  assert.equal(ran.status, 0, ran.stdout);
  const folders = [...ran.stdout.matchAll(/TEMP (.+)$/gm)].map(
    (found) => found[1] ?? "",
  );
  assert.equal(folders.length, 2, ran.stdout);
  assert.notEqual(folders[0], folders[1]);
  for (const folder of folders)
    assert.match(folder.slice(temp.length + 1), /^kobtest-\d+-\w{6}$/);
  assert.deepEqual(left(temp), theirs);
});

// A test that needs a folder without a factory would find the project's own
// above it, and start a real Kobble there: the run uses another folder.
function project() {
  const top = mkdtempSync(join(tmpdir(), "p-"));
  mkdirSync(join(top, "factory", "scratch", "tmp"), { recursive: true });
  writeFileSync(join(top, "factory", "factory.json"), "{}");
  return { top, scratch: join(top, "factory", "scratch", "tmp") };
}

const SAID =
  /^The tests' temporary folder .+ is inside a project with a factory/gm;

for (const how of ["directly", "through a link"])
  test(`a run with its temporary folder inside a project, ${how}, uses one outside`, () => {
    const { top, scratch } = project();
    let named = scratch;
    if (how === "through a link") {
      named = join(mkdtempSync(join(tmpdir(), "l-")), "tmp");
      symlinkSync(scratch, named, "junction");
    }
    const { theirs, run } = computer("", named);
    const ran = run();
    assert.equal(ran.status, 0, ran.stdout);
    const child = /^CHILD (.+)$/m.exec(ran.stdout)?.[1] ?? "";
    assert.match(child, /kobtest-\d+-\w{6}$/);
    assert.ok(!resolve(child).startsWith(top + sep), child);
    assert.ok(!existsSync(child), "the run's folder is removed");
    assert.equal(ran.stdout.match(SAID)?.length, 1, ran.stdout);
    assert.deepEqual(left(scratch), theirs);
  });

test("a run with its temporary folder outside a project keeps it, and says nothing", () => {
  const { temp, run } = computer("");
  const ran = run();
  assert.equal(ran.status, 0, ran.stdout);
  assert.ok(/^CHILD (.+)$/m.exec(ran.stdout)?.[1]?.startsWith(temp + sep));
  assert.equal(ran.stdout.match(SAID), null, ran.stdout);
});

test("the computer's normal temporary folder, whatever TMPDIR, TEMP and TMP name", () => {
  const named = { TMPDIR: "/in", TEMP: "/in", TMP: "/in" };
  const linux = normalTemps("linux", named);
  assert.deepEqual(linux, ["/tmp", "/var/tmp"]);
  // macOS falls back to the folder Linux shares with everybody.
  const [shared] = linux;
  assert.deepEqual(
    normalTemps("darwin", named, () => "/var/folders/ab/cd/T/\n"),
    ["/var/folders/ab/cd/T", shared],
  );
  assert.deepEqual(
    normalTemps("darwin", named, () => ""),
    [shared],
  );
  assert.deepEqual(
    normalTemps("win32", {
      ...named,
      LOCALAPPDATA: "C:\\Users\\sam\\AppData\\Local",
      SystemRoot: "C:\\Windows",
    }),
    ["C:\\Users\\sam\\AppData\\Local\\Temp", "C:\\Windows\\Temp"],
  );
  assert.deepEqual(
    normalTemps("win32", { ...named, USERPROFILE: "C:\\Users\\sam" }),
    ["C:\\Users\\sam\\AppData\\Local\\Temp", "C:\\Windows\\Temp"],
  );
});

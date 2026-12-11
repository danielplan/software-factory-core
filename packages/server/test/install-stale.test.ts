import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  runChecks,
  type Shell,
} from "../src/extensions/factory/builder/checks.ts";
import { installIfStale } from "../src/extensions/factory/builder/install.ts";

// A copy's packages follow its lock file: installed when missing, and again
// when main brought another lock file (Coval's copy kept an old Kobble after
// main pinned a new one), never twice for the same one.

test("a copy installs its packages when they are missing or the lock file changed", async () => {
  const copy = mkdtempSync(join(tmpdir(), "install-"));
  const ran: string[] = [];
  const shell: Shell = (cwd, command) => {
    ran.push(command);
    return Promise.resolve({ ok: true, output: "" });
  };
  const lock = (version: string) => {
    writeFileSync(
      join(copy, "package-lock.json"),
      JSON.stringify({
        packages: { "node_modules/software-factory": { version } },
      }),
    );
  };

  lock("0.14.2");
  await installIfStale(copy, copy, shell);
  await installIfStale(copy, copy, shell);
  assert.deepEqual(ran, ["npm ci"]);

  // Main pinned a newer Kobble: the old install is not kept.
  lock("0.15.9");
  await installIfStale(copy, copy, shell);
  assert.deepEqual(ran, ["npm ci", "npm ci"]);

  // The packages were removed: installed again.
  rmSync(join(copy, "node_modules"), { recursive: true });
  await installIfStale(copy, copy, shell);
  assert.equal(ran.length, 3);

  // A failed install is not taken as done.
  const failing: Shell = (cwd, command) => {
    ran.push(command);
    return Promise.resolve({ ok: false, output: "no network" });
  };
  lock("0.16.0");
  assert.equal((await installIfStale(copy, copy, failing)).ok, false);
  await installIfStale(copy, copy, shell);
  assert.equal(ran.length, 5);
});

test("a copy without a lock file installs nothing", async () => {
  const copy = mkdtempSync(join(tmpdir(), "install-"));
  const ran: string[] = [];
  const shell: Shell = (cwd, command) => {
    ran.push(command);
    return Promise.resolve({ ok: true, output: "" });
  };
  assert.deepEqual(await installIfStale(copy, copy, shell), {
    ok: true,
    output: "",
  });
  assert.deepEqual(ran, []);
});

// Seen on the build line: every copy's sync stopped on "too many symbolic
// links" inside node_modules, and the same install failed again on retry.
test("an install stopped by a link loop starts afresh once, without the old packages", async () => {
  const copy = mkdtempSync(join(tmpdir(), "install-loop-"));
  writeFileSync(join(copy, "package-lock.json"), "{}");
  mkdirSync(join(copy, "node_modules", "a"), { recursive: true });
  mkdirSync(join(copy, "apps", "web", "node_modules", "b"), {
    recursive: true,
  });
  const seen: boolean[] = [];
  let calls = 0;
  const shell: Shell = () => {
    calls += 1;
    seen.push(existsSync(join(copy, "apps", "web", "node_modules")));
    return Promise.resolve(
      calls === 1
        ? { ok: false, output: "npm error code ELOOP\nnpm error syscall mkdir" }
        : { ok: true, output: "" },
    );
  };
  const done = await installIfStale(copy, copy, shell);
  assert.equal(done.ok, true);
  assert.deepEqual(seen, [true, false]);
  rmSync(copy, { recursive: true, force: true });
});

test("a check whose command is missing installs the copy's packages afresh and runs once more", async () => {
  const copy = mkdtempSync(join(tmpdir(), "install-"));
  writeFileSync(join(copy, "package-lock.json"), "{}");
  const ran: string[] = [];
  // The first install left the program out; the second brings it.
  const shell: Shell = (cwd, command) => {
    ran.push(command);
    if (command === "npm ci") return Promise.resolve({ ok: true, output: "" });
    return Promise.resolve(
      ran.filter((one) => one === "npm ci").length < 2
        ? { ok: false, output: "sh: run-p: command not found" }
        : { ok: true, output: "" },
    );
  };
  // Installed before (its stamp says so), yet the command is not there.
  await installIfStale(copy, copy, shell);
  const outcome = await runChecks(
    copy,
    [{ name: "Shop", folder: copy, command: "run-p check:*" }],
    shell,
  );
  assert.equal(outcome.passed, true);
  assert.deepEqual(ran, ["npm ci", "run-p check:*", "npm ci", "run-p check:*"]);
});

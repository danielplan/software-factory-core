import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Shell } from "../src/extensions/factory/builder/checks.ts";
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

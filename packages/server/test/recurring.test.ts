import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import {
  checkRecurs,
  recurringLine,
} from "../src/extensions/signals/recurring.ts";
import type { SieveDeps } from "../src/extensions/signals/sieve-deps.ts";

const project = mkdtempSync(path.join(tmpdir(), "recurring-"));
after(() => {
  rmSync(project, { recursive: true, force: true });
});

const git = (...args: string[]) =>
  execFileSync(
    GIT,
    ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
    { cwd: project },
  );
git("init", "-q");
git("commit", "-q", "--allow-empty", "-m", "#12 The total adds up");
git("tag", "v1.3.0");
git("commit", "-q", "--allow-empty", "-m", "#14 Not released yet");

// Signals by id, each with the version it was seen on; cards 12 and 14 are
// finished, 13 is open.
const deps = (versions: Record<string, string>) =>
  ({
    project,
    store: {
      sorting: () => ({ groups: [] }),
      get: (_kind: string, id: string) => ({ id, version: versions[id] }),
    },
    cards: () => [
      { number: 12, closed: true },
      { number: 13, closed: false },
      { number: 14, closed: true },
    ],
  }) as unknown as SieveDeps;

const check = (version: string, card: number) =>
  checkRecurs(deps({ "S-1": version }), { signals: ["S-1"], recurs: [card] });

test("a bug seen in a version that has the fix is recurring", async () => {
  await assert.doesNotReject(check("1.3.0", 12));
  await assert.doesNotReject(check("v1.10.0", 12));
});

test("an older version, an open card or an unreleased fix is not", async () => {
  await assert.rejects(check("1.2.9", 12), /not recurring/);
  await assert.rejects(check("2.0.0", 13), /no finished card/);
  await assert.rejects(check("2.0.0", 14), /not released yet/);
});

test("the ticket says how often it was fixed, and links each fix", () => {
  assert.match(
    recurringLine({ recurs: [12, 14] }),
    /2 times before \(#12, #14\)/,
  );
  assert.equal(recurringLine({}), "");
});

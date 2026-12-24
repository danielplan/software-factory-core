import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  didNotStart,
  inCopyOfMain,
  type TryCopyTools,
} from "../src/extensions/factory/builder/try-copy.ts";
import { ScreensDidNotStart } from "../src/extensions/factory/builder/screens-failed.ts";
import { CopyProblem } from "../src/plugs/work.ts";
import { available, copyWithShop } from "./copy-with-shop.ts";

// The copy Sieve tries a bug out in: the feature check's start, on a copy of
// main of its own, tidied afterwards.

function tools(patch: Partial<TryCopyTools> = {}) {
  const path = copyWithShop();
  const log: string[] = [];
  const made: TryCopyTools = {
    workspace: {
      path,
      prepareReadOnly: () => {
        log.push("copy made");
        return Promise.resolve();
      },
    },
    available,
    ready: () => {
      log.push("packages ready");
      return Promise.resolve({ ok: true, output: "" });
    },
    products: (_copy, _available, _activity, work) => {
      log.push("products started");
      return work([
        { id: "shop", address: "http://localhost:20099", screen: true },
      ]).finally(() => log.push("products stopped"));
    },
    tidy: () => {
      log.push("copy tidied");
      return Promise.resolve();
    },
    ...patch,
  };
  return { made, path, log };
}

test("the work gets a copy of main with its products started, where its pictures go, and what to tell the agent; everything is stopped and tidied after", async () => {
  const { made, path, log } = tools();
  const shots = join(path, "factory", "scratch");
  const answer = await inCopyOfMain(made, (copy) => {
    log.push("work");
    assert.equal(copy.path, path);
    assert.equal(copy.shots, shots);
    assert.ok(existsSync(shots));
    writeFileSync(join(shots, "x.png"), "x");
    assert.match(copy.about, /running at http:\/\/localhost:20099/);
    return Promise.resolve("done");
  });
  assert.equal(answer, "done");
  assert.deepEqual(log, [
    "copy made",
    "packages ready",
    "products started",
    "work",
    "products stopped",
    "copy tidied",
  ]);
  assert.equal(existsSync(shots), false);
});

test(
  "a demo server an earlier try-out left beside the copy is stopped before this one starts",
  { skip: process.platform === "win32" },
  async () => {
    const { made, path } = tools();
    const beside = `${path}-demo-server`;
    mkdirSync(beside);
    const left = spawn(
      process.execPath,
      ["-e", "console.log(1); setTimeout(() => {}, 60_000)"],
      { cwd: beside, stdio: ["ignore", "pipe", "ignore"] },
    );
    const ended = once(left, "exit");
    try {
      await once(left.stdout, "data");
      await inCopyOfMain(made, async () => {
        await ended;
        return "done";
      });
      assert.equal(left.signalCode, "SIGTERM");
    } finally {
      left.kill("SIGKILL");
    }
  },
);

test("a copy that cannot be made, packages that do not install, products that do not start, or no page to open: Could not try, with the reason, and the work never runs", async () => {
  let worked = false;
  const work = () => {
    worked = true;
    return Promise.resolve("x");
  };
  const cases: [Partial<TryCopyTools>, RegExp][] = [
    [
      {
        workspace: {
          path: mkdtempSync(join(tmpdir(), "try-copy-")),
          prepareReadOnly: () => Promise.reject(new Error("no network")),
        },
      },
      /could not make a copy of the product: no network/,
    ],
    [
      {
        ready: () => Promise.resolve({ ok: false, output: "a\nnpm ERR! boom" }),
      },
      /packages could not be installed in a copy:\na\nnpm ERR! boom/,
    ],
    [
      {
        products: () =>
          Promise.reject(
            new ScreensDidNotStart(
              "The factory could not start the copy's products to check the feature (**Shop** did not answer, tried twice), so the check did not run.\n\n- **Shop** (`shop`): Did not start. Port in use.",
            ),
          ),
      },
      /^The product did not start in a copy of its own\.\n\n- Shop: Did not start/,
    ],
    [
      { products: (_c, _a, _o, run) => run([]) },
      /starts no product with a page/,
    ],
  ];
  for (const [patch, why] of cases) {
    const { made, log } = tools(patch);
    await assert.rejects(
      inCopyOfMain(made, work),
      (error: unknown) =>
        error instanceof CopyProblem && why.test(error.message),
    );
    if (patch.workspace === undefined) assert.ok(log.includes("copy tidied"));
  }
  assert.equal(worked, false);
});

test("the feature check's words are left out of what the team reads", () => {
  assert.equal(
    didNotStart("The factory could not start it.\n\n- one\n\n- two"),
    "The product did not start in a copy of its own.\n\n- one\n\n- two",
  );
});

test("what the team reads is plain: no markdown, no program output", () => {
  assert.equal(
    didNotStart(
      "The factory could not start it.\n\n- **Shop** (`shop`): Shop stopped while starting. Look at the technical details, then press Try again.\n\n```\nerror at /some/path\n```",
    ),
    "The product did not start in a copy of its own.\n\n- Shop: Shop stopped while starting.",
  );
});

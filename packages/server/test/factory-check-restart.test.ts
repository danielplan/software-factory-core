import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { join } from "node:path";

import { Launcher } from "@software-factory/launcher";
import type { Part } from "@software-factory/core";

import { withCheckControl } from "../src/extensions/factory/builder/check-control.ts";

function ownedPart(id: string, port: number, dependsOn: string[]): Part {
  return {
    id,
    name: id,
    area: "products",
    does: "Runs the check fixture.",
    dependsOn,
    start: "button",
    port: { fixed: port },
    run: [
      process.execPath,
      "-e",
      "require('node:http').createServer((q,s)=>s.end(String(process.pid))).listen(Number(process.argv[1]),'127.0.0.1')",
      String(port),
    ],
  };
}

test("a check restarts its own backend and keeps the browser-facing fixture running", async () => {
  const port = 40_070 + (process.pid % 200) * 100;
  const root = mkdtempSync(join(tmpdir(), "restart-check-"));
  const parts = [
    ownedPart("api", port, []),
    ownedPart("page", port + 1, ["api"]),
    ownedPart("fixture", port + 2, []),
  ];
  const started = parts.map(({ id }, index) => ({
    id,
    address: "http://127.0.0.1:" + String(port + index),
    screen: id === "page",
  }));
  const launcher = new Launcher({ root, parts });
  const pids = () =>
    Promise.all(
      started.map(async (part) => await (await fetch(part.address)).text()),
    );
  try {
    await launcher.start("page");
    await launcher.start("fixture");
    const before = await pids();
    await withCheckControl(
      { started, restart: (part) => launcher.restartOwnedPart(part) },
      async (control) => {
        assert.ok(control);
        const base = control.env.FACTORY_CHECK_RESTART_URL;
        assert.ok(base);
        const token = control.env.FACTORY_CHECK_RESTART_TOKEN;
        assert.ok(token);
        const headers = {
          authorization: "Bearer " + token,
        };
        assert.equal(
          (await fetch(base + "/api", { method: "POST" })).status,
          403,
        );
        assert.equal(
          (await fetch(base + "/other-lane", { method: "POST", headers }))
            .status,
          404,
        );
        const restarted = await fetch(base + "/api", {
          method: "POST",
          headers,
        });
        assert.equal(restarted.status, 200, await restarted.text());
        const after = await pids();
        assert.notEqual(after[0], before[0]);
        assert.deepEqual(after.slice(1), before.slice(1));
      },
    );
  } finally {
    await launcher.stopAll();
    launcher.close();
  }
});

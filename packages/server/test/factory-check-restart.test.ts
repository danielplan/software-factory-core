import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { join } from "node:path";

import { Launcher } from "@software-factory/launcher";
import type { Part } from "@software-factory/core";

import { withCheckControl } from "../src/extensions/factory/builder/check-control.ts";
import { runningOf } from "../src/extensions/factory/builder/copy-servers.ts";
import { ownPorts } from "../../../scripts/test-ports.ts";
import { waitTime } from "./waiting.ts";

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

async function until(check: () => boolean): Promise<void> {
  const inTime = waitTime();
  while (!check()) {
    assert.ok(inTime(), "waited too long");
    await new Promise((done) => setTimeout(done, 50));
  }
}

test("a product found running already is marked as not the step's", () => {
  const parts = [ownedPart("api", 1, []), ownedPart("page", 2, ["api"])].map(
    (part) => (part.id === "page" ? { ...part, open: "/" } : part),
  );
  const state = new Launcher({ root: tmpdir(), parts });
  const seen = state.state().map((view) => ({
    ...view,
    light: "running" as const,
    outside: view.id === "api",
  }));
  state.close();
  const links = new Map([["page", "http://127.0.0.1:2/"]]);
  assert.deepEqual(runningOf(tmpdir(), parts, seen, links), [
    { id: "page", address: "http://127.0.0.1:2/", screen: true },
    {
      id: "api",
      address: "http://127.0.0.1:1",
      screen: false,
      outside: true,
    },
  ]);
});

test("a check restarts its own backend and keeps the browser-facing fixture running", async () => {
  const port = (await ownPorts()) + 70;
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
        // It stops unexpectedly: the same address brings it back.
        process.kill(Number(after[0]));
        await until(() => launcher.state()[0]?.light === "problem");
        const revived = await fetch(base + "/api", {
          method: "POST",
          headers,
        });
        assert.equal(revived.status, 200, await revived.text());
        assert.notEqual((await pids())[0], after[0]);
      },
    );
  } finally {
    await launcher.stopAll();
    launcher.close();
  }
});

test("a product started outside the check is not offered, and is refused in words", async () => {
  const started = [
    { id: "api", address: "http://127.0.0.1:1", screen: false },
    {
      id: "shop",
      address: "http://127.0.0.1:2",
      screen: true,
      outside: true as const,
    },
  ];
  const asked: string[] = [];
  const restart = (part: string) => {
    asked.push(part);
    return Promise.resolve();
  };
  await withCheckControl({ started, restart }, async (control) => {
    assert.ok(control);
    assert.match(control.guide, /product ids: api\./);
    const {
      FACTORY_CHECK_RESTART_URL: base,
      FACTORY_CHECK_RESTART_TOKEN: token,
    } = control.env;
    assert.ok(base && token);
    const headers = { authorization: "Bearer " + token };
    const post = async (id: string) => {
      const response = await fetch(base + "/" + id, {
        method: "POST",
        headers,
      });
      return { status: response.status, text: await response.text() };
    };
    const outside = await post("shop");
    assert.equal(outside.status, 403);
    assert.match(outside.text, /shop was not started by this check/);
    const unknown = await post("other");
    assert.equal(unknown.status, 404);
    assert.match(unknown.text, /no product "other".*api/);
    assert.deepEqual(asked, []);
  });
});

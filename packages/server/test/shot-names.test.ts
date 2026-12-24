import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { playwrightBrowser } from "../src/kobble/browser.ts";
import { shotPath, withFullPath } from "../src/kobble/shot-names.ts";

// A screenshot is where the agent then looks, and the answer says where.

const folders = { root: "/copy", short: "/copy/runs", unnamed: "/copy/own" };

test("a short name goes to the run's folder, a path from the copy stays, no name gets one", () => {
  const at = (filename: string) => shotPath({ filename }, folders);
  assert.equal(at("list.png"), join("/copy/runs", "list.png"));
  assert.equal(at("factory/runs/a.png"), "/copy/factory/runs/a.png");
  assert.equal(at("/copy/runs/a.png"), "/copy/runs/a.png");
  assert.equal(
    shotPath({ type: "jpeg" }, folders, new Date("2026-01-02T03:04:05.006Z")),
    join("/copy/own", "page-2026-01-02T03-04-05-006Z.jpeg"),
  );
  assert.equal(
    withFullPath('"- [Screenshot](./runs/list.png)"', "/copy/runs/list.png"),
    '"- [Screenshot](/copy/runs/list.png)"',
  );
});

// The real browser, through the factory, as a session calls it.
async function call(url: string, session: string, body: object) {
  const got = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(session ? { "mcp-session-id": session } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", ...body }),
  });
  const id = got.headers.get("mcp-session-id") ?? session;
  return { id, said: await got.text() };
}

test("named and unnamed screenshots of the real browser are found at the paths it answers", async () => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), "shots-")));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  const browser = await playwrightBrowser({
    saveIn: copy,
    localFiles: true,
    namesIn: runs,
  });
  try {
    const { id } = await call(browser.url, "", {
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "test", version: "1" },
      },
    });
    await call(browser.url, id, { method: "notifications/initialized" });
    const shoot = async (args: object) => {
      const { said } = await call(browser.url, id, {
        id: 2,
        method: "tools/call",
        params: { name: "browser_take_screenshot", arguments: args },
      });
      const path = /\[Screenshot[^\]]*\]\(([^)]+?\.png)\)/.exec(said)?.[1];
      assert.ok(path, said);
      return path;
    };
    const short = await shoot({ filename: "list.png" });
    assert.equal(short, join(runs, "list.png"));
    assert.ok(existsSync(short));
    const unnamed = await shoot({});
    assert.ok(unnamed.startsWith(join(copy, "factory", "scratch")));
    assert.ok(existsSync(unnamed));
    assert.ok(!readdirSync(copy).includes("list.png"));
  } finally {
    browser.close();
  }
});

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { playwrightBrowser } from "../src/kobble/browser.ts";
import { shotPath, withFullPath, withNote } from "../src/kobble/shot-names.ts";
import { call } from "./mcp-call.ts";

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

test("a note goes first in the answer, plain or in a stream, and makes it an error", () => {
  const answer = {
    jsonrpc: "2.0",
    id: 2,
    result: { content: [{ type: "text", text: "why" }] },
  };
  const noted = {
    ...answer,
    result: {
      content: [
        { type: "text", text: "No picture." },
        { type: "text", text: "why" },
      ],
      isError: true,
    },
  };
  assert.deepEqual(
    JSON.parse(withNote(JSON.stringify(answer), "No picture.")),
    noted,
  );
  assert.equal(
    withNote(
      `event: message\ndata: ${JSON.stringify(answer)}\n\n`,
      "No picture.",
    ),
    `event: message\ndata: ${JSON.stringify(noted)}\n\n`,
  );
  assert.equal(
    withNote('{"id":2,"error":{"code":1,"message":"why"}}', "No picture."),
    '{"id":2,"error":{"code":1,"message":"No picture. why"}}',
  );
});

// A full Chromium makes a socket in the temporary folder, and a socket's path
// is short: inside the test run's own folder it does not start. Its folder is
// one of the computer's (PWTEST_SOCKETS_DIR, scripts/test-setup.mjs), removed
// after the test.
function shortTemp(): () => void {
  const own = tmpdir();
  const folder = mkdtempSync(join(process.env.PWTEST_SOCKETS_DIR ?? own, "b-"));
  Object.assign(process.env, { TMPDIR: folder });
  return () => {
    Object.assign(process.env, { TMPDIR: own });
    rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
  };
}

// The real browser, through the factory, as a session calls it.
test("screenshots of the real browser are found at the paths it answers, and a failed one says so", async (t) => {
  const copy = realpathSync(mkdtempSync(join(tmpdir(), "shots-")));
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  t.after(shortTemp());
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
    const take = async (args: object) =>
      (
        await call(browser.url, id, {
          id: 2,
          method: "tools/call",
          params: { name: "browser_take_screenshot", arguments: args },
        })
      ).said;
    const shoot = async (args: object) => {
      const said = await take(args);
      const path = /\[Screenshot[^\]]*\]\(([^)]+?\.png)\)/.exec(said)?.[1];
      assert.ok(path, said);
      assert.ok(existsSync(path));
      assert.doesNotMatch(said, /was saved/);
      return path;
    };
    const full = join(runs, "full.png");
    assert.equal(await shoot({ filename: full }), full);
    const short = await shoot({ filename: "list.png" });
    assert.equal(short, join(runs, "list.png"));
    const unnamed = await shoot({});
    assert.ok(unnamed.startsWith(join(copy, "factory", "scratch")));
    assert.ok(!readdirSync(copy).includes("list.png"));
    // Forced to fail: no element by that name.
    const missing = { target: "#nowhere", element: "nothing" };
    const none = await take({ ...missing, filename: "none.png" });
    assert.match(none, /"isError":true/);
    assert.ok(
      none.includes(`No picture was saved at ${join(runs, "none.png")}`),
      none,
    );
    assert.ok(!existsSync(join(runs, "none.png")));
    const again = await take({ ...missing, filename: "list.png" });
    assert.ok(again.includes("No new picture was saved"), again);
    assert.ok(existsSync(short));
  } finally {
    browser.close();
  }
});

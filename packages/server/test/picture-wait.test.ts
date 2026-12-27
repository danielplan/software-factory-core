import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { type TestContext, test } from "node:test";

import { claudeArgs } from "../../core/src/agents/claude.ts";
import { picturesHeld, type Waits } from "../src/kobble/picture-wait.ts";

// A picture an agent opens waits until its browser is done.

// A browser whose screenshot is saved, or not, only when the test says so.
async function slowBrowser(t: TestContext, waits: Waits = { arrivingMs: 20 }) {
  const root = mkdtempSync(join(tmpdir(), "picture-wait-"));
  let answer: ((save: boolean) => void) | undefined;
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (part: Buffer) => (body += part.toString()));
    request.on("end", () => {
      const { params } = JSON.parse(body) as {
        params: { arguments: { filename: string } };
      };
      answer = (save) => {
        if (save)
          writeFileSync(resolve(root, params.arguments.filename), "new");
        response.end("{}");
      };
    });
  });
  await new Promise<void>((done) => {
    server.listen({ port: 0, host: "127.0.0.1" }, done);
  });
  const { port } = server.address() as AddressInfo;
  const browser = await picturesHeld(
    { url: `http://127.0.0.1:${String(port)}/mcp`, close: () => undefined },
    root,
    waits,
  );
  t.after(() => {
    browser.close();
    server.closeAllConnections();
    server.close();
    rmSync(root, { recursive: true, force: true });
  });
  return {
    root,
    browser,
    take: (filename: string) =>
      fetch(browser.url, {
        method: "POST",
        body: JSON.stringify({
          id: 1,
          method: "tools/call",
          params: {
            name: "browser_take_screenshot",
            arguments: { filename },
          },
        }),
      }).then((done) => done.text()),
    answer: (save: boolean) => {
      answer?.(save);
    },
  };
}

// The hook as the agent's program runs it: its command, with the call it
// asks about on standard input. Both programs' names for the file.
function opening(
  hold: string,
  root: string,
  input: { file_path?: string; path?: string },
): Promise<string> {
  const args = claudeArgs({
    cwd: root,
    prompt: "",
    readOnly: false,
    onActivity: () => undefined,
    mcp: { name: "browser", url: "", headers: {}, pictureHold: hold },
  });
  const settings = JSON.parse(args[args.indexOf("--settings") + 1] ?? "") as {
    hooks: {
      PreToolUse: { matcher: string; hooks: { command: string }[] }[];
    };
  };
  const [before] = settings.hooks.PreToolUse;
  assert.equal(before?.matcher, "Read");
  const words = (before.hooks[0]?.command.match(/"(?:\\.|[^"])*"/g) ?? []).map(
    (word) => JSON.parse(word) as string,
  );
  const [file = "", ...rest] = words;
  return new Promise((done, fail) => {
    const child = execFile(file, rest, (error, out) => {
      if (error) fail(new Error(error.message));
      else done(out);
    });
    child.stdin?.end(JSON.stringify({ cwd: root, tool_input: input }));
  });
}

const soon = (ms: number) => new Promise((done) => setTimeout(done, ms));

test("opening a picture waits for the browser, also for a call not yet arrived", async (t) => {
  const { root, browser, take, answer } = await slowBrowser(t, {
    arrivingMs: 1500,
  });
  let opened: string | undefined;
  const open = opening(browser.pictureHold, root, { file_path: "a.png" }).then(
    (said) => (opened = said),
  );
  // Asked for before the browser got the call.
  await soon(500);
  const taken = take("a.png");
  await soon(1500);
  assert.equal(opened, undefined);
  answer(true);
  await taken;
  assert.equal(await open, "");
});

test("a retake that saved nothing refuses the older picture, until one is saved", async (t) => {
  const { root, browser, take, answer } = await slowBrowser(t);
  const file = join(root, "a.png");
  writeFileSync(file, "old");
  utimesSync(file, new Date(0), new Date(0));
  const open = () =>
    opening(browser.pictureHold, root, { path: "a.png" }).then(String);
  const failed = take("a.png");
  const during = open();
  await soon(100);
  answer(false);
  await failed;
  assert.match(await during, /"permissionDecision":"deny".*no new picture/i);
  assert.match(await open(), /no new picture/i);
  const again = take("a.png");
  await soon(100);
  answer(true);
  await again;
  assert.equal(await open(), "");
});

test("a picture that was never saved, and any other file, are not held back", async (t) => {
  const { root, browser, take, answer } = await slowBrowser(t);
  const failed = take("a.png");
  await soon(100);
  answer(false);
  await failed;
  const open = (path: string) =>
    opening(browser.pictureHold, root, { file_path: path });
  assert.equal(await open("a.png"), "");
  const pending = take("b.png");
  await soon(100);
  assert.equal(await open("notes.md"), "");
  answer(true);
  await pending;
});

test("a browser that does not answer does not hold a picture for ever", async (t) => {
  const { root, browser, take, answer } = await slowBrowser(t, {
    arrivingMs: 20,
    limitMs: 300,
  });
  const taken = take("a.png");
  await soon(100);
  const said = await opening(browser.pictureHold, root, { path: "a.png" });
  assert.match(said, /has not answered/);
  answer(false);
  await taken;
});

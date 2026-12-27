// A browser call that is not answered ends at the limit, and the browser is
// started again: the next call works, in the same conversation.

import assert from "node:assert/strict";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { limitedBrowser, type Running } from "../src/kobble/browser-limit.ts";
import { shotsNamed } from "../src/kobble/shot-names.ts";
import { call } from "./mcp-call.ts";

type Said = {
  id?: number;
  method?: string;
  params?: { name?: string };
};

async function bodyOf(request: IncomingMessage): Promise<Said> {
  let text = "";
  for await (const piece of request) text += String(piece);
  return JSON.parse(text || "{}") as Said;
}

const LISTED = [
  { name: "browser_run_code_unsafe", description: "Run code." },
  { name: "browser_click", description: "Click." },
];

// A pretend browser: it names itself in every answer, knows only the
// sessions it opened, and never answers the tool "hang".
async function pretend(number: number, ended: number[]): Promise<Running> {
  const sessions = new Set<string>();
  const server = createServer((request, response) => {
    void bodyOf(request).then((said) => {
      const asked = request.headers["mcp-session-id"];
      if (said.method === "initialize") {
        const id = `session-${String(number)}`;
        sessions.add(id);
        response.setHeader("mcp-session-id", id);
      } else if (typeof asked !== "string" || !sessions.has(asked)) {
        response.writeHead(404).end();
        return;
      } else response.setHeader("mcp-session-id", asked);
      if (said.id === undefined) {
        response.writeHead(202).end();
        return;
      }
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.flushHeaders();
      const { name } = said.params ?? {};
      if (name === "hang" || name === "browser_take_screenshot") return;
      const answer = {
        jsonrpc: "2.0",
        id: said.id,
        result:
          said.method === "tools/list"
            ? { tools: LISTED }
            : {
                content: [{ type: "text", text: `browser ${String(number)}` }],
              },
      };
      response.end(`event: message\ndata: ${JSON.stringify(answer)}\n\n`);
    });
  });
  await new Promise<void>((done) => {
    server.listen({ port: 0, host: "127.0.0.1" }, done);
  });
  const end = () => {
    ended.push(number);
    server.closeAllConnections();
    server.close();
  };
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${String(port)}/mcp`, close: end, kill: end };
}

test("the tools a call can run long in say how long one may take", async () => {
  const browser = await limitedBrowser(() => pretend(1, []));
  try {
    const { id } = await call(browser.url, "", {
      id: 1,
      method: "initialize",
    });
    const { said } = await call(browser.url, id, {
      id: 2,
      method: "tools/list",
    });
    const data = /^data: (.+)$/m.exec(said)?.[1] ?? "";
    const [script, click] = (
      JSON.parse(data) as { result: { tools: { description: string }[] } }
    ).result.tools;
    assert.match(
      script?.description ?? "",
      /^Run code\.\n\nOne browser call may take 120 seconds at most/,
    );
    assert.equal(click?.description, "Click.");
  } finally {
    browser.close();
  }
});

const tool = (id: number, name: string) => ({
  id,
  method: "tools/call",
  params: { name },
});

test("a call that is not answered ends with a plain message, and the next one works on a new browser", async () => {
  const ended: number[] = [];
  let started = 0;
  const browser = await limitedBrowser(() => pretend(++started, ended), 300);
  try {
    const { id } = await call(browser.url, "", {
      id: 1,
      method: "initialize",
    });
    assert.match(
      (await call(browser.url, id, tool(2, "snapshot"))).said,
      /browser 1/,
    );

    const [first, second] = await Promise.all([
      call(browser.url, id, tool(3, "hang")),
      call(browser.url, id, tool(4, "hang")),
    ]);
    for (const [answer, asked] of [
      [first, 3],
      [second, 4],
    ] as const) {
      const data = /^data: (.+)$/m.exec(answer.said)?.[1] ?? "";
      const said = JSON.parse(data) as {
        id: number;
        result: { isError: boolean; content: { text: string }[] };
      };
      assert.equal(said.id, asked);
      assert.equal(said.result.isError, true);
      assert.match(
        said.result.content[0]?.text ?? "",
        /browser stopped answering/,
      );
    }

    const next = await call(browser.url, id, tool(5, "snapshot"));
    assert.match(next.said, /browser 2/);
    assert.equal(next.id, id);
    assert.deepEqual(ended, [1]);
    assert.equal(started, 2);
  } finally {
    browser.close();
  }
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(ended, [1, 2]);
});

test("a screenshot stopped at the limit says no picture was saved", async () => {
  const root = join(tmpdir(), "shots-limit");
  const browser = await shotsNamed(
    await limitedBrowser(() => pretend(1, []), 300),
    { root, short: root, unnamed: root },
  );
  try {
    const { id } = await call(browser.url, "", {
      id: 1,
      method: "initialize",
    });
    const { said } = await call(
      browser.url,
      id,
      tool(2, "browser_take_screenshot"),
    );
    assert.match(said, /No picture was saved at .*page-.*\.png/);
    assert.match(said, /browser stopped answering/);
  } finally {
    browser.close();
  }
});

// The tools an agent step ends with and waits with, asked over MCP as a
// session does.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import { appLog } from "../src/extensions/factory/builder/app-lines.ts";
import {
  startStepTools,
  type StepKind,
} from "../src/extensions/factory/builder/step-tools.ts";
import { waitFor } from "../src/extensions/factory/builder/wait-for.ts";

const closers: (() => Promise<unknown>)[] = [];
after(async () => {
  for (const close of closers) await close();
});

async function session(step: StepKind) {
  const copy = mkdtempSync(join(tmpdir(), "step-tools-"));
  const tools = await startStepTools({ step, copy, card: 7 });
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(tools.mcp.url), {
      requestInit: { headers: tools.mcp.headers },
    }),
  );
  closers.push(() => client.close(), tools.close);
  const call = async (name: string, args: Record<string, unknown>) => {
    const answer = await client.callTool({ name, arguments: args });
    const content = answer.content as { text: string }[];
    return { text: content[0]?.text ?? "", refused: answer.isError === true };
  };
  return { copy, tools, call };
}

describe("the step tools", () => {
  it("writes the one page, its pictures named from its folder", async () => {
    const { copy, call } = await session("try");
    await call("note", { page: "# Old" });
    const picture = join(copy, "factory", "runs", "issue-7-dot.png");
    await call("note", { page: `# New\n\n![The dot](${picture})` });
    const runs = join(copy, "factory", "runs", "issue-7.md");
    assert.equal(
      readFileSync(runs, "utf8"),
      "# New\n\n![The dot](issue-7-dot.png)\n",
    );
  });

  it("ends with the step's own word, and no other", async () => {
    const { tools, call } = await session("try");
    assert.equal((await call("done", { word: "ready" })).refused, true);
    assert.equal(tools.ended(), null);
    await call("done", { word: "needs you" });
    assert.deepEqual(tools.ended(), { word: "needs you" });
  });

  it("asks with the kind, and with Kobble's own problem in general words", async () => {
    const { tools, call } = await session("build");
    await call("ask", {
      question: "Which one?\n\nTwo fit.\n\n1. This\n\n   The first.",
      kind: "decide",
      kobble_title: "A step stopped",
      kobble_what: "It stopped.",
    });
    const ended = tools.ended();
    assert.ok(ended?.word === "ask");
    assert.equal(ended.ask.question, "Which one?");
    assert.equal(ended.kobble?.title, "A step stopped");
  });
});

describe("waiting", () => {
  const clock = () => {
    let at = 0;
    return {
      now: () => at,
      wait: async (ms: number) => {
        at += ms;
      },
    };
  };

  it("comes back when words appear or go, or with what is there", async () => {
    const pages = ["Building…", "Building…", "Done: 3 cards"];
    let at = 0;
    const look = async () => pages[Math.min(at++, 2)] ?? "";
    const found = await waitFor({ words: "3 cards" }, { look, ...clock() });
    assert.match(found, /^It happened after 2 s/);
    at = 0;
    const gone = await waitFor({ gone: "building" }, { look, ...clock() });
    assert.match(gone, /^It happened/);
    const late = await waitFor(
      { words: "never", seconds: 3 },
      { look, ...clock() },
    );
    assert.match(late, /^Not yet after 3 s[\s\S]*Done: 3 cards/);
    await assert.rejects(waitFor({ words: "x" }, {}), /No page is open/);
  });

  it("waits for an address on this computer only, and for a card's column", async () => {
    const server = createServer((_request, response) => response.end("ok"));
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    closers.push(async () => server.close());
    const { port } = server.address() as AddressInfo;
    assert.match(
      await waitFor({ address: `http://127.0.0.1:${String(port)}/` }, {}),
      /It answers 200/,
    );
    await assert.rejects(
      async () => waitFor({ address: "http://example.com/" }, {}),
      /on this computer/,
    );
    const columns = ["Building", "Review"];
    let at = 0;
    const found = await waitFor(
      { card: 3, column: "review" },
      { column: async () => columns[at++] ?? "Review", ...clock() },
    );
    assert.match(found, /in Review/);
  });

  const app = {
    id: "page",
    name: "The page",
    ports: [0],
    lines: ["Error: cannot find module"],
  };

  it("pauses when only a time is named, never longer than 30 seconds", async () => {
    const time = clock();
    assert.equal(await waitFor({ seconds: 5 }, time), "Paused for 5 s.");
    assert.equal(await waitFor({ seconds: 300 }, time), "Paused for 30 s.");
    assert.equal(time.now(), 35_000);
    await assert.rejects(waitFor({ card: 3, seconds: 5 }, time), /Say what/);
    await assert.rejects(waitFor({}, time), /Say what/);
  });

  it("gives up after a minute on an address where nothing runs", async () => {
    const gone = createServer();
    await new Promise<void>((done) => gone.listen(0, "127.0.0.1", done));
    const { port } = gone.address() as AddressInfo;
    await new Promise((done) => gone.close(done));
    const apps = () => [{ ...app, ports: [port] }];
    for (const host of ["127.0.0.1", "localhost"]) {
      const said = await waitFor(
        { address: `http://${host}:${String(port)}/`, seconds: 300 },
        { apps, ...clock() },
      );
      assert.match(said, /^Not yet after 60 s\. Nothing is running there yet/);
      assert.match(said, /may still be starting[\s\S]*cannot find module/);
    }
  });

  it("keeps waiting for an app that is there but does not answer", async () => {
    const server = createServer((request) => request.socket.destroy());
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
    closers.push(async () => server.close());
    const { port } = server.address() as AddressInfo;
    const said = await waitFor(
      { address: `http://127.0.0.1:${String(port)}/`, seconds: 90 },
      clock(),
    );
    assert.equal(said, "Not yet after 90 s. It does not answer.");
  });

  it("brings what the apps wrote when a wait on the page gives up", async () => {
    const said = await waitFor(
      { words: "never", seconds: 1 },
      { look: async () => "Building", apps: () => [app], ...clock() },
    );
    assert.match(said, /The page \(`page`\) last wrote:[\s\S]*find module/);
  });

  it("reads what an app wrote whenever asked, and says when there is none", async () => {
    const { call } = await session("build");
    assert.match((await call("app_log", {})).text, /started no app/);
    assert.match(appLog([app], "page"), /cannot find module/);
    assert.match(appLog([app], "other"), /It started: page\./);
    assert.match(appLog([{ ...app, lines: [] }]), /has written nothing/);
  });
});

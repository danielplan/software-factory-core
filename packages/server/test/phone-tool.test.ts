import assert from "node:assert/strict";
import { test } from "node:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import {
  pageText,
  writePage,
} from "../src/extensions/factory/builder/page-file.ts";
import { readPage } from "../src/extensions/factory/builder/page.ts";
import { Phones } from "../src/extensions/factory/phone/phones.ts";
import {
  pageMark,
  reviewedOf,
} from "../src/extensions/factory/builder/review-note.ts";
import { phoneAppOf, turnPhone } from "../src/extensions/factory/phone/step.ts";
import { computerWith, deviceOf, folderOf } from "./phone-fixtures.ts";

// The agent's "phone" tool, and the page's word when it had none (#996).

const PART = {
  id: "app",
  name: "App",
  area: "products" as const,
  does: "",
  type: "screen" as const,
  start: "auto" as const,
  dependsOn: [],
  phone: "expo-go" as const,
};

test("finds the phone app among the started products", () => {
  const started = [
    { id: "app", address: "http://127.0.0.1:4100/" },
    { id: "api", address: "http://127.0.0.1:4101/" },
  ];
  assert.deepEqual(phoneAppOf(folderOf(), [PART], started), {
    port: 4100,
    ports: [4100, 4101],
  });
  assert.equal(phoneAppOf(folderOf(), [PART], []), null);
});

const phonesOf = (closed: string[], computer = computerWith("linux")) =>
  new Phones({
    folder: folderOf(),
    computer,
    memory: () => 64 * 1024 ** 3,
    pollMs: 5,
    start: () => Promise.resolve(deviceOf(closed)),
  });

async function callOf(url: string, headers: Record<string, string>) {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(url), {
      requestInit: { headers },
    }),
  );
  return client;
}

test("starts the simulator on the first call and closes it with the step", async () => {
  const closed: string[] = [];
  const called: [string, Record<string, unknown>][] = [];
  const lines: string[] = [];
  const phone = await turnPhone({
    phones: phonesOf(closed),
    need: { port: 4100, ports: [4100] },
    copy: folderOf(),
    card: 7,
    onActivity: (line) => lines.push(line),
    control: () =>
      Promise.resolve({
        call: (name, args) => {
          called.push([name, args]);
          return Promise.resolve({
            content: [{ type: "text" as const, text: name }],
          });
        },
        close: () => Promise.resolve(),
      }),
  });
  assert.ok(phone.mcp);
  assert.deepEqual(lines, []);
  const client = await callOf(phone.mcp.url, phone.mcp.headers);
  await client.callTool({ name: "tap", arguments: { x: 1, y: 2 } });
  await client.callTool({ name: "screenshot", arguments: { name: "list" } });
  assert.deepEqual(called[0], [
    "mobile_click_on_screen_at_coordinates",
    { device: "made-up", x: 1, y: 2 },
  ]);
  assert.match(String(called.at(-1)?.[1].saveTo), /issue-7-phone-list\.png$/);
  assert.deepEqual(lines, ["Opening the app on the phone simulator"]);
  await client.close();
  await phone.close();
  assert.deepEqual(closed, ["closed"]);
});

test("without a simulator there is no tool, and the page says so", async () => {
  const copy = folderOf();
  const phone = await turnPhone({
    phones: phonesOf([], computerWith("linux", [])),
    need: { port: 4100, ports: [4100] },
    copy,
    card: 7,
    onActivity: () => {},
  });
  assert.equal(phone.mcp, null);
  writePage(copy, 7, "# Tried\n\n- [x] It saves");
  phone.note();
  phone.note();
  assert.equal(readPage(pageText(copy, 7)).browserOnly, "setup");
  assert.equal(pageText(copy, 7).split("phone-browser-only").length, 2);
  assert.equal(readPage(pageText(copy, 7)).after, "");
});

test("a step without a phone app gets nothing", async () => {
  const phone = await turnPhone({
    phones: phonesOf([]),
    need: undefined,
    copy: folderOf(),
    card: 7,
    onActivity: () => {},
  });
  assert.equal(phone.mcp, null);
});

test("the review note keeps the word about the simulator", () => {
  const page = readPage(
    "- [ ] It scrolls\n\n<!-- software-factory:phone-browser-only memory -->",
  );
  const note = pageMark({ page, word: "needs you" });
  assert.equal(reviewedOf(note)?.page.browserOnly, "memory");
});

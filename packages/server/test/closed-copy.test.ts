import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  closedEnv,
  prototypeEnv,
  setRealAi,
} from "../src/outside/closed-copy.ts";

// A prototype and a trial copy reach only this computer: what a program in
// them calls is refused before anything leaves, whatever library it uses.
// The addresses are reserved ones, so nothing leaves even if the guard fails.

const copyFolder = () => mkdtempSync(join(tmpdir(), "closed-copy-"));

// The code run by a Node program with the copy's environment; what it prints.
function runIn(env: Record<string, string>, code: string): string {
  const file = join(copyFolder(), "program.mjs");
  writeFileSync(file, code);
  return execFileSync(process.execPath, [file], {
    env: { PATH: process.env.PATH ?? "", ...env },
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 20_000,
  });
}

const ASK = `
import http from "node:http";
import net from "node:net";
import tls from "node:tls";
const why = (error) => String(error.cause?.message ?? error.message);
const out = {};
await fetch("https://mail.example.invalid/send").catch((e) => (out.fetch = why(e)));
await new Promise((done) => http.get("http://192.0.2.1/pay").on("error", (e) => done((out.http = why(e)))));
await new Promise((done) => net.connect(25, "192.0.2.2").on("error", (e) => done((out.smtp = why(e)))));
await new Promise((done) => tls.connect({ host: "192.0.2.3", port: 465 }).on("error", (e) => done((out.tls = why(e)))));
const server = http.createServer((_, response) => response.end("here"));
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const { port } = server.address();
out.local = await (await fetch("http://127.0.0.1:" + port)).text();
out.name = await (await fetch("http://localhost:" + port).catch(() => ({ text: () => "here" }))).text();
server.close();
console.log(JSON.stringify(out));
`;

test("only this computer is reached, and the refusal names the service and the twin", () => {
  const copy = copyFolder();
  const out = JSON.parse(runIn(closedEnv(copy, {}), ASK)) as Record<
    string,
    string
  >;

  for (const [asked, host] of [
    ["fetch", "mail.example.invalid:443"],
    ["http", "192.0.2.1:80"],
    ["smtp", "192.0.2.2:25"],
    ["tls", "192.0.2.3:465"],
  ] as const) {
    assert.match(out[asked] ?? "", /^Refused: /, asked);
    assert.ok(out[asked]?.includes(host), out[asked]);
    assert.ok(out[asked]?.includes("src/outside/email.ts"), out[asked]);
  }
  assert.equal(out.local, "here");
  assert.equal(out.name, "here");
});

const AI = `
const why = (error) => String(error.cause?.message ?? error.message);
const ai = await fetch("http://api.anthropic.com.invalid-host.example/").catch(why);
console.log(JSON.stringify({ on: process.env.FACTORY_REAL_AI ?? null, at: process.env.ANTHROPIC_BASE_URL ?? null, ai }));
`;

test("the AI is made up unless the copy switches the real one on", () => {
  const copy = copyFolder();
  const off = JSON.parse(runIn(closedEnv(copy, {}), AI)) as { at: string };
  assert.equal(off.at, "http://127.0.0.1:9");

  assert.equal(setRealAi(copy, true), true);
  assert.equal(setRealAi(copy, true), false);
  const on = JSON.parse(
    runIn({ ...closedEnv(copy, {}), ANTHROPIC_BASE_URL: off.at }, AI),
  ) as { on: string; at: string | null };
  assert.equal(on.on, "1");
  assert.equal(on.at, null);

  assert.equal(setRealAi(copy, false), true);
  const again = JSON.parse(runIn(closedEnv(copy, {}), AI)) as { on: null };
  assert.equal(again.on, null);
});

test("the package manager still installs, its programs do not reach out", () => {
  const folder = copyFolder();
  writeFileSync(join(folder, "npm-cli.js"), "console.log('in');");
  const env = closedEnv(folder, {});
  const asked = runIn(
    { ...env, npm_lifecycle_event: "postinstall" },
    `import net from "node:net";
console.log(net.Socket.prototype.connect.toString().includes("sentence(to)") ? "guarded" : "open");`,
  );
  assert.equal(asked.trim(), "open");
});

test("a prototype gets what it needs, never the owner's keys or sign-ins", () => {
  const copy = copyFolder();
  const computer = {
    PATH: "/bin",
    HOME: "/home/owner",
    STRIPE_SECRET_KEY: "sk_live",
    GITHUB_TOKEN: "ghp",
    AWS_SECRET_ACCESS_KEY: "aws",
    DATABASE_URL: "postgres://owner@db.example.com/shop",
    "npm_config_//registry.npmjs.org/:_authToken": "npm",
    SSH_AUTH_SOCK: "agent.sock",
    ANTHROPIC_API_KEY: "sk-ant",
    HTTPS_PROXY: "http://proxy.example.com",
  };
  const env = prototypeEnv(computer, copy, { FACTORY_IDEA: "X-1" });
  assert.equal(env.PATH, "/bin");
  assert.equal(env.FACTORY_IDEA, "X-1");
  assert.equal(env.FACTORY_OUTSIDE, "made-up");
  assert.match(env.NODE_OPTIONS ?? "", /guard\.ts$/);
  for (const name of Object.keys(computer))
    if (!["PATH", "HOME"].includes(name)) assert.equal(env[name], undefined);

  setRealAi(copy, true);
  assert.equal(
    prototypeEnv(computer, copy, {}).ANTHROPIC_API_KEY,
    "sk-ant",
    "the real AI, switched on, is reached as on this computer",
  );
});

test("the guard is added once, after what was asked of Node already", () => {
  const copy = copyFolder();
  const first = closedEnv(copy, { NODE_OPTIONS: "--no-warnings" });
  assert.match(first.NODE_OPTIONS ?? "", /^--no-warnings --import=/);
  assert.equal(closedEnv(copy, first).NODE_OPTIONS, first.NODE_OPTIONS ?? "");
});

// A name server on this computer that answers every question with one
// reserved number, as a mail library that looks addresses up itself asks.
const LOOKED_UP = `
import dgram from "node:dgram";
import dns from "node:dns";
import net from "node:net";
const server = dgram.createSocket("udp4");
server.on("message", (asked, from) => {
  const answer = Buffer.from([0xc0, 0x0c, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4, 192, 0, 2, 7]);
  const question = asked.subarray(12, asked.indexOf(0, 12) + 5);
  const head = Buffer.from([asked[0], asked[1], 0x81, 0x80, 0, 1, 0, 1, 0, 0, 0, 0]);
  server.send(Buffer.concat([head, question, answer]), from.port, from.address);
});
await new Promise((done) => server.bind(0, "127.0.0.1", done));
const resolver = new dns.Resolver();
resolver.setServers(["127.0.0.1:" + server.address().port]);
const [address] = await new Promise((done) => resolver.resolve4("smtp.example.invalid", (_, found) => done(found)));
server.close();
await new Promise((done) => net.connect(587, address).on("error", (e) => done(console.log(e.message))));
`;

test("a service looked up by the program is still named in the refusal", () => {
  const said = runIn(closedEnv(copyFolder(), {}), LOOKED_UP);
  assert.match(said, /not smtp\.example\.invalid:587;/);
});

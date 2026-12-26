import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore, readCompany, saveCompany } from "@software-factory/core";

import { tellPrototypesTheNetwork } from "../src/app/reach.ts";
import { phoneUrlIn, versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode, type VersionRun } from "../src/prototypes/mode.ts";
import { git, inGit } from "./git-project.ts";
import { waitTime } from "./waiting.ts";

// A prototype on the owner's phone: the start command is told this
// computer's address on the network, says where a phone opens it, and the
// run carries that address with its QR code.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

// A page on a free port that also says where a phone on the network opens
// it, from the address the factory gave it.
const SERVER = `node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>{const p=s.address().port;if(process.env.FACTORY_LAN_HOST)console.log('FACTORY_PHONE_URL=exp://'+process.env.FACTORY_LAN_HOST+':'+p);console.log('FACTORY_URL=http://127.0.0.1:'+p)})"`;

function project() {
  const parent = mkdtempSync(join(tmpdir(), "phone-"));
  const folder = join(parent, "shop");
  const root = join(folder, "factory");
  mkdirSync(join(root, "kobble"), { recursive: true });
  writeFileSync(join(root, "factory.json"), JSON.stringify({ name: "Shop" }));
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  const read = readCompany(join(root, "factory.json"));
  assert.ok("company" in read);
  saveCompany(root, { ...read.company, prototype: { start: SERVER } });
  git(folder, "init", "--quiet", "--initial-branch=main");
  inGit(folder);
  const store = new KobbleStore(root);
  for (const thing of store.board("X-1").things)
    if (thing.kind === "prototype") git(folder, "branch", thing.branch);
  return { folder, root };
}

async function running(mode: PrototypeMode): Promise<VersionRun> {
  await mode.start("X-1", "A");
  const inTime = waitTime();
  for (;;) {
    const run = mode.runOf("X-1", "A");
    if (run.state === "running" || run.state === "failed") return run;
    assert.ok(inTime(), "it never came up");
    await new Promise((done) => setTimeout(done, 50));
  }
}

function modeOf(on: ReturnType<typeof project>): PrototypeMode {
  return new PrototypeMode({
    project: on.folder,
    root: on.root,
    onChange: () => undefined,
    copyOf: (idea, key) =>
      versionCopy(on.folder, idea, key, `proto/${idea}-${key.toLowerCase()}`),
  });
}

test("the phone's address is read from its own line: Expo Go or a web address", () => {
  assert.equal(
    phoneUrlIn("FACTORY_PHONE_URL=exp://shop-mac.local:8081"),
    "exp://shop-mac.local:8081",
  );
  assert.equal(
    phoneUrlIn("  FACTORY_PHONE_URL=https://shop-mac.local:5301/  "),
    "https://shop-mac.local:5301/",
  );
  assert.equal(phoneUrlIn("FACTORY_URL=http://localhost:5301"), null);
  assert.equal(phoneUrlIn("FACTORY_PHONE_URL=file:///etc"), null);
});

test("on the network, a running prototype says where a phone opens it, with its QR code", async () => {
  const before = process.env.FACTORY_LAN_HOST;
  process.env.FACTORY_LAN_HOST = "shop-mac.local";
  const mode = modeOf(project());
  try {
    const run = await running(mode);
    assert.equal(run.state, "running");
    assert.match(run.phone?.url ?? "", /^exp:\/\/shop-mac\.local:\d+$/);
    assert.ok((run.phone?.qr.size ?? 0) > 20);
    assert.match(run.phone?.qr.path ?? "", /^M\d+ \d+h1v1h-1z/);
    await mode.stop("X-1", "A");
    assert.equal(mode.runOf("X-1", "A").phone, null);
  } finally {
    mode.close();
    if (before === undefined) delete process.env.FACTORY_LAN_HOST;
    else process.env.FACTORY_LAN_HOST = before;
  }
});

test("on this computer only, a prototype is not told the network and has no phone address", async () => {
  const before = process.env.FACTORY_LAN_HOST;
  tellPrototypesTheNetwork({ lan: false, key: "" });
  assert.equal(process.env.FACTORY_LAN_HOST, undefined);
  const mode = modeOf(project());
  try {
    const run = await running(mode);
    assert.equal(run.state, "running");
    assert.equal(run.phone, null);
  } finally {
    mode.close();
    if (before !== undefined) process.env.FACTORY_LAN_HOST = before;
  }
});

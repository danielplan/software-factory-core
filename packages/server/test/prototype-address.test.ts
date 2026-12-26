import assert from "node:assert/strict";
import { type ChildProcess, spawn } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { portsRunningIn } from "@software-factory/launcher";
import { KobbleStore, readCompany, saveCompany } from "@software-factory/core";

import { runAppTool } from "../src/extensions/explorations/run-app-acts.ts";
import { versionCopy } from "../src/prototypes/copies.ts";
import { PrototypeMode, type VersionRun } from "../src/prototypes/mode.ts";
import { Refused } from "../src/refused.ts";
import { git, inGit } from "./git-project.ts";
import { waitTime } from "./waiting.ts";

// A prototype keeps its address when the factory restarts in the middle of
// Doodle's turn: a start of a version whose server already runs from its
// copy adopts that server, a start that fails ends with a problem, and
// Doodle can point the card at a server it finds running from the copy.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

// A page on a free port, said by its FACTORY_URL line; each start is noted
// in starts.txt of the folder it runs in.
const SERVER = `echo start >> starts.txt && node -e "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log('FACTORY_URL=http://127.0.0.1:'+s.address().port))"`;

function project(start: string) {
  const parent = mkdtempSync(join(tmpdir(), "address-"));
  const folder = join(parent, "shop");
  const root = join(folder, "factory");
  mkdirSync(join(root, "kobble"), { recursive: true });
  writeFileSync(join(root, "factory.json"), JSON.stringify({ name: "Shop" }));
  cpSync(join(ACME, "factory", "kobble"), join(root, "kobble"), {
    recursive: true,
  });
  const read = readCompany(join(root, "factory.json"));
  assert.ok("company" in read);
  saveCompany(root, { ...read.company, prototype: { start } });
  git(folder, "init", "--quiet", "--initial-branch=main");
  inGit(folder);
  const store = new KobbleStore(root);
  for (const thing of store.board("X-1").things)
    if (thing.kind === "prototype") git(folder, "branch", thing.branch);
  return { folder, root };
}

// A prototype mode over the project; a second one is the factory after a
// restart (it knows nothing of what ran before).
function modeOf(on: ReturnType<typeof project>): PrototypeMode {
  return new PrototypeMode({
    project: on.folder,
    root: on.root,
    onChange: () => undefined,
    copyOf: (idea, key) =>
      versionCopy(on.folder, idea, key, `proto/${idea}-${key.toLowerCase()}`),
  });
}

async function settled(mode: PrototypeMode): Promise<VersionRun> {
  const inTime = waitTime();
  for (;;) {
    const run = mode.runOf("X-1", "A");
    if (run.state === "running" || run.state === "failed") return run;
    assert.ok(inTime(), "it never came up");
    await new Promise((done) => setTimeout(done, 50));
  }
}

// A page served by a program running in `folder`, as a vite server of an
// earlier run of the factory would be.
async function serving(
  folder: string,
): Promise<{ url: string; child: ChildProcess }> {
  mkdirSync(folder, { recursive: true });
  const child = spawn(
    process.execPath,
    [
      "-e",
      "const s=require('http').createServer((q,r)=>r.end('ok')).listen(0,'127.0.0.1',()=>console.log(s.address().port))",
    ],
    { cwd: folder, stdio: ["ignore", "pipe", "ignore"] },
  );
  const port = await new Promise<string>((done) => {
    child.stdout.once("data", (data: Buffer) => {
      done(String(data).trim());
    });
  });
  return { url: `http://127.0.0.1:${port}`, child };
}

test("a start after a restart adopts the server that runs from the version's copy", async () => {
  const on = project(SERVER);
  const before = modeOf(on);
  const after = modeOf(on);
  try {
    await before.start("X-1", "A");
    const first = await settled(before);
    assert.equal(first.state, "running");
    assert.ok(first.url);

    // The factory restarted: the server stayed, and the start asks again.
    await after.start("X-1", "A");
    const run = await settled(after);
    assert.equal(run.state, "running");
    assert.equal(run.url, first.url);
    assert.equal(run.problem, null);
    assert.equal(run.start, null);
    const folder = after.copyOf("X-1", "A").folder;
    assert.equal(
      readFileSync(join(folder, "starts.txt"), "utf8"),
      "start\n",
      "a second server was started",
    );
  } finally {
    after.close();
    before.close();
  }
});

// The shape of a product with an API and a page: two servers from its copy,
// the API on the lower port (its root is an error page), the page on the
// other, which the start command names.
const API_AND_PAGE = `echo start >> starts.txt && node -e "
const h=require('http');
const a=h.createServer(),b=h.createServer();
let n=0;
const up=()=>{
  if(++n<2)return;
  const [low,high]=[a,b].sort((x,y)=>x.address().port-y.address().port);
  low.on('request',(q,r)=>{r.statusCode=404;r.end('Cannot GET /')});
  high.on('request',(q,r)=>r.end('<html>page</html>'));
  console.log('FACTORY_URL=http://127.0.0.1:'+high.address().port);
};
a.listen(0,'127.0.0.1',up);b.listen(0,'127.0.0.1',up);
"`;

test("after a restart the prototype is taken up at the address its start gave, never at the API on the lower port", async () => {
  const on = project(API_AND_PAGE);
  const before = modeOf(on);
  const after = modeOf(on);
  try {
    await before.start("X-1", "A");
    const first = await settled(before);
    assert.equal(first.state, "running");
    assert.ok(first.url);
    const folder = after.copyOf("X-1", "A").folder;
    const ports = portsRunningIn(folder);
    assert.equal(ports.length, 2, "an API and a page run from the copy");
    assert.notEqual(
      Number(URL.parse(first.url)?.port),
      ports[0],
      "the page is not on the lowest port",
    );

    await after.start("X-1", "A");
    const run = await settled(after);
    assert.equal(run.state, "running");
    assert.equal(run.url, first.url);
    assert.equal(readFileSync(join(folder, "starts.txt"), "utf8"), "start\n");
  } finally {
    after.close();
    before.close();
  }
});

test("an address kept that no longer serves a page is not taken up: the prototype starts again", async () => {
  const on = project(API_AND_PAGE);
  const before = modeOf(on);
  const after = modeOf(on);
  try {
    await before.start("X-1", "A");
    const first = await settled(before);
    const folder = after.copyOf("X-1", "A").folder;
    // What was kept points at the API: it answers, with an error page.
    const [api] = portsRunningIn(folder);
    writeFileSync(
      `${folder}.run.json`,
      JSON.stringify({ url: `http://127.0.0.1:${String(api)}` }),
    );
    await after.start("X-1", "A");
    const run = await settled(after);
    assert.equal(run.state, "running");
    assert.notEqual(run.url, `http://127.0.0.1:${String(api)}`);
    assert.notEqual(run.url, first.url);
    assert.equal(
      readFileSync(join(folder, "starts.txt"), "utf8"),
      "start\nstart\n",
    );
  } finally {
    after.close();
    before.close();
  }
});

test("a start that fails ends with a problem, never with no address", async () => {
  for (const [command, why] of [
    ["echo 'Error: port 5173 is already in use' && exit 1", /already in use/],
    ["echo started", /did not say where/],
  ] as const) {
    const mode = modeOf(project(command));
    try {
      await mode.start("X-1", "A");
      const run = await settled(mode);
      assert.equal(run.state, "failed");
      assert.equal(run.url, null);
      assert.equal(run.start, null);
      assert.match(run.problem ?? "", why);
    } finally {
      mode.close();
    }
  }
});

test("Doodle sets a prototype's address to a server that runs from its copy", async () => {
  const on = project(SERVER);
  const mode = modeOf(on);
  const servers: ChildProcess[] = [];
  try {
    const folder = mode.copyOf("X-1", "A").folder;
    const mine = await serving(join(folder, "packages", "web"));
    servers.push(mine.child);
    mode.set("X-1", "A", { state: "failed", problem: "no address" });

    mode.setAddress("X-1", "A", `${mine.url}/`);
    const run = mode.runOf("X-1", "A");
    assert.equal(run.state, "running");
    assert.equal(run.url, `${mine.url}/`);
    assert.equal(run.problem, null);

    // Another copy's program is not this prototype's.
    const other = await serving(mode.copyOf("X-1", "B").folder);
    servers.push(other.child);
    assert.throws(
      () => mode.setAddress("X-1", "A", other.url),
      (error: unknown) =>
        error instanceof Refused &&
        /runs from this prototype/.test(error.message),
    );
    // Nor an address on another computer, nor one nothing serves.
    for (const address of [
      "https://192.168.1.20:5173",
      "https://example.com",
      "not an address",
      "http://127.0.0.1:1",
    ])
      assert.throws(
        () => mode.setAddress("X-1", "A", address),
        (error: unknown) => error instanceof Refused,
      );
    assert.equal(mode.runOf("X-1", "A").url, `${mine.url}/`);
    assert.equal(existsSync(join(folder, "starts.txt")), false);
  } finally {
    for (const child of servers) child.kill();
    mode.close();
  }
});

test("Doodle's run_app tool answers where the prototype now opens, or why not", () => {
  const asked: string[][] = [];
  const tool = runAppTool("X-1", {
    keyOf: () => "A",
    makers: () =>
      ({
        address: (id: string, prototype: string, address: string) => {
          asked.push([id, prototype, address]);
          if (address.includes("elsewhere"))
            throw new Refused("Not from its copy.");
          return `${address}#build`;
        },
      }) as never,
    expert: {} as never,
  });
  assert.equal(
    tool.found("card-a", "http://127.0.0.1:5173"),
    "The card card-a now opens at http://127.0.0.1:5173#build.",
  );
  assert.deepEqual(asked, [["X-1", "A", "http://127.0.0.1:5173"]]);
  assert.throws(() => tool.found("card-a", "https://elsewhere"), Refused);
});

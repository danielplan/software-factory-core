import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, afterEach, beforeEach, test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import { kobbleHome } from "../src/code-host.ts";
import { githubCodeHost } from "../src/extensions/github/code-host.ts";
import { FeedbackBoard } from "../src/feedback/board.ts";
import { feedbackRoutes } from "../src/feedback/routes.ts";
import { kobbleSender } from "../src/feedback/sender.ts";
import type { Cli } from "../src/github-cli.ts";
import { plugsOf } from "./plugs.ts";
import { pretendClaude } from "./pretend-claude.ts";

// A Kobble that runs only to be tried (KOBBLE_TRIAL) keeps its feedback
// board on this computer: whatever sends, the real host is never asked.

const SOURCE = "github:acme/software-factory-core";
const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

let before: string | undefined;
beforeEach(() => {
  before = process.env.KOBBLE_TRIAL;
  process.env.KOBBLE_TRIAL = "1";
});
afterEach(() => {
  if (before === undefined) delete process.env.KOBBLE_TRIAL;
  else process.env.KOBBLE_TRIAL = before;
});

// The real GitHub, remembering everything it was asked.
function realHost() {
  const asked: string[][] = [];
  const cli: Cli = {
    run: (args) => {
      asked.push(args);
      return Promise.resolve({ code: 0, out: "[]", err: "" });
    },
    start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
  };
  const hosts = {
    github: (repository: string) => githubCodeHost(cli, repository),
  };
  return { hosts, asked };
}

function demo() {
  const project = mkdtempSync(join(tmpdir(), "trial-board-"));
  made.push(project);
  const factory = join(project, "factory");
  mkdirSync(join(factory, "settings"), { recursive: true });
  return { project, factory };
}

const url = new URL("http://localhost/");

// Every way of sending, as the server wires them.
function senders(project: string, factory: string) {
  const real = realHost();
  const plugs = plugsOf(new KobbleStore(factory));
  const { routes } = feedbackRoutes({
    project,
    hosts: real.hosts,
    claude: pretendClaude([]).claude,
    signals: () => plugs.signals,
    personas: () => plugs.personas,
    changed: () => undefined,
    onSignals: () => undefined,
    source: SOURCE,
  });
  // The builder's and the retrospectives' own board, on the same home.
  const board = new FeedbackBoard(
    kobbleHome(real.hosts, factory, SOURCE),
    join(factory, "settings", "feedback-sent.json"),
  );
  const call = (name: string, body: object) => {
    const route = routes[name];
    assert.ok(route, name);
    return Promise.resolve(route(body, url));
  };
  const builder = kobbleSender({
    board,
    words: () => ({ names: [], paths: [] }),
    version: "1.0.0",
    byItself: () => true,
  });
  return {
    asked: real.asked,
    board,
    page: () =>
      call("POST /api/feedback/send", { kind: "wish", title: "A dark look" }),
    sprocket: () =>
      call("POST /api/feedback/report", {
        kind: "bug",
        title: "The page stays white",
        what: "It stays white.",
      }),
    builder: () =>
      builder({
        kind: "bug",
        title: "The builder stops early",
        what: "It stops.",
        expected: "",
      }),
    retrospectives: () => board.send("bug", "A check ran twice", "It did."),
    thumb: (number: number) => call("POST /api/feedback/thumb", { number }),
    view: () =>
      call("GET /api/feedback", {}) as Promise<{
        url: string;
        login: string | null;
        posts: { number: number; title: string; state: string; url: string }[];
        mine: { number: number; title: string }[];
      }>,
  };
}

test("every way of sending lands on the made-up board and can be read back", async () => {
  const { project, factory } = demo();
  const on = senders(project, factory);
  await on.page();
  await on.sprocket();
  await on.builder();
  await on.retrospectives();
  await on.thumb(1);
  const view = await on.view();
  const titles = [
    "A check ran twice",
    "The builder stops early",
    "The page stays white",
    "A dark look",
  ];
  assert.deepEqual(
    view.posts.map((one) => one.title),
    titles,
  );
  assert.deepEqual(view.mine.length, 4);
  assert.ok(view.posts.every((one) => one.state === "sent"));
  assert.ok(view.login);
  for (const link of [view.url, ...view.posts.map((one) => one.url)])
    assert.ok(link.startsWith("#"), link);
  assert.deepEqual(on.asked, []);
});

test("with the made-up board unreadable, sending is refused and nothing goes to the real one", async () => {
  const { project, factory } = demo();
  writeFileSync(join(factory, "settings", "trial-board.json"), "{ broken");
  const on = senders(project, factory);
  const refused = { message: /made-up feedback board/ };
  await assert.rejects(on.page(), refused);
  await assert.rejects(on.sprocket(), refused);
  await assert.rejects(on.builder(), refused);
  await assert.rejects(on.retrospectives(), refused);
  await assert.rejects(on.thumb(1), refused);
  assert.deepEqual((await on.view()).posts, []);
  assert.deepEqual(on.asked, []);
});

test("a made-up board that cannot be written refuses the post", async () => {
  const { project, factory } = demo();
  rmSync(join(factory, "settings"), { recursive: true });
  writeFileSync(join(factory, "settings"), "a file in the way");
  const on = senders(project, factory);
  await assert.rejects(on.page(), { message: /made-up feedback board/ });
  assert.deepEqual(on.asked, []);
});

test("a normal factory sends to the real board", async () => {
  delete process.env.KOBBLE_TRIAL;
  const { factory } = demo();
  const real = realHost();
  const home = kobbleHome(real.hosts, factory, SOURCE);
  await home?.host.issues?.search("x");
  assert.equal(home?.host.issues?.url.startsWith("https://github.com/"), true);
  assert.equal(real.asked.length, 1);
});

// A core whose environment maker and server are stand-ins: the server only
// writes down what it was told.
function coreCopy(): string {
  const copy = join(mkdtempSync(join(tmpdir(), "demo-start-")), "a");
  made.push(dirname(copy));
  const file = (path: string, text: string) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  file(
    join(copy, "scripts", "make-environment.ts"),
    `import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(process.argv[2] + "/factory", { recursive: true });
writeFileSync(process.argv[2] + "/factory/factory.json", "{}");
`,
  );
  file(
    join(copy, "packages", "server", "bin", "software-factory.ts"),
    `import { writeFileSync } from "node:fs";
writeFileSync(process.argv[2] + "/told", process.env.KOBBLE_TRIAL ?? "");
`,
  );
  file(
    join(copy, "scripts", "demo-case", "demo.ts"),
    "export function markDemo() {}\n",
  );
  file(
    join(copy, "scripts", "demo-case", "pretend.ts"),
    "export function pretendEnv() {\n  return {};\n}\n",
  );
  copyFileSync(
    join(import.meta.dirname, "../../../scripts/kobble-demo-server.mjs"),
    join(copy, "scripts", "kobble-demo-server.mjs"),
  );
  return copy;
}

test("the demo server tells its Kobble it is only a trial", () => {
  const copy = coreCopy();
  const env = { ...process.env };
  delete env.KOBBLE_TRIAL;
  delete env.KOBBLE_STAND_IN_BOARD;
  delete env.FACTORY_CHECK_FIXTURE;
  env.SOFTWARE_FACTORY_HOME = `${copy}-home`;
  const ran = spawnSync(
    process.execPath,
    [join(copy, "scripts", "kobble-demo-server.mjs")],
    { env, encoding: "utf8" },
  );
  assert.equal(ran.status, 0, ran.stderr);
  assert.equal(readFileSync(join(`${copy}-demo-server`, "told"), "utf8"), "1");
});

// The prototype's start command with a copy whose server only writes down the
// sign-in it was given, then ends the watcher that runs it.
function signInOfPrototype(trialBoard: boolean): string {
  const copy = coreCopy();
  const file = (path: string, text: string) => {
    mkdirSync(dirname(join(copy, path)), { recursive: true });
    writeFileSync(join(copy, path), text);
  };
  file("package-lock.json", "{}");
  file("node_modules/.prototype-lock.json", "{}");
  if (trialBoard) file("packages/server/src/feedback/trial-board.ts", "");
  file(
    "packages/server/bin/software-factory.ts",
    `import { writeFileSync } from "node:fs";
writeFileSync(
  process.argv[2] + "/told",
  [process.env.KOBBLE_TRIAL, process.env.GH_TOKEN ?? "own"].join(" "),
);
process.kill(process.ppid, "SIGTERM");
`,
  );
  const env: NodeJS.ProcessEnv = { ...process.env, FACTORY_COPY: copy };
  delete env.GH_TOKEN;
  delete env.KOBBLE_TRIAL;
  const script = join(
    import.meta.dirname,
    "../../../scripts/kobble-prototype.mjs",
  );
  const ran = spawnSync(process.execPath, [script], {
    env,
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.equal(ran.status, 0, ran.stderr);
  return readFileSync(join(`${copy}-demo`, "told"), "utf8");
}

test("a prototype of an older Kobble, without the made-up board, cannot sign in to GitHub", () => {
  assert.equal(signInOfPrototype(false), "1 kobble-trial-no-sign-in");
  assert.equal(signInOfPrototype(true), "1 own");
});

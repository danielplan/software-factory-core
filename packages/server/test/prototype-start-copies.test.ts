import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

// Kobble's own prototype start (scripts/kobble-prototype.mjs) is run from the
// project's folder, in a prototype's copy of any age: a version cut on an
// older main keeps that main's code until it is brought up to date. So the
// demo's environment is made by the copy's own script when it has one, and
// the older way (its examples/acme copied) when it has not. The copy here is
// made of stand-ins: a server and Vite that only answer.

const START = join(
  import.meta.dirname,
  "..",
  "..",
  "..",
  "scripts",
  "kobble-prototype.mjs",
);

const SERVES = `
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
const at = process.argv.indexOf("--port");
const port = Number(process.argv[at + 1]);
writeFileSync(process.argv[2] + "/told", JSON.stringify(process.env));
createServer((_, answer) => answer.end("ok")).listen(port, "127.0.0.1");
`;

function file(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

// A copy that answers when started, with Acme's demo as a plain folder.
function copyOfCore(): string {
  const copy = join(mkdtempSync(join(tmpdir(), "start-copy-")), "a");
  file(join(copy, "package-lock.json"), "{}");
  file(join(copy, "node_modules", ".prototype-lock.json"), "{}");
  file(join(copy, "examples", "acme", "factory", "factory.json"), "{}\n");
  file(
    join(copy, "examples", "acme", "factory", "kobble", "signals", "S-1"),
    "",
  );
  file(join(copy, "packages", "server", "bin", "software-factory.ts"), SERVES);
  file(
    join(copy, "packages", "dashboard", "vite.config.ts"),
    "export default {};",
  );
  const vite = join(copy, "node_modules", ".bin", "vite");
  file(
    vite,
    `#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
const config = readFileSync(process.argv[process.argv.indexOf("--config") + 1], "utf8");
const port = Number(/port: (\\d+)/.exec(config)[1]);
createServer((_, answer) => answer.end("ok")).listen(port, "127.0.0.1");
`,
  );
  chmodSync(vite, 0o755);
  return copy;
}

async function startedIn(copy: string): Promise<string> {
  const start = spawn(process.execPath, [START], {
    cwd: copy,
    env: {
      ...process.env,
      FACTORY_COPY: copy,
      FACTORY_PROJECT: copy,
      SOFTWARE_FACTORY_HOME: "the-owners",
      SOFTWARE_FACTORY_RESUME_PROJECTS: "{}",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    return await new Promise<string>((done, fail) => {
      let said = "";
      start.stdout.on("data", (chunk: Buffer) => {
        said += chunk.toString();
        const found = /FACTORY_URL=(\S+)/.exec(said);
        if (found?.[1]) done(found[1]);
      });
      start.on("exit", () => {
        fail(new Error(`It stopped before it said where it runs: ${said}`));
      });
    });
  } finally {
    start.kill("SIGTERM");
  }
}

test("a copy from before make-environment.ts existed starts on its own demo", async () => {
  const copy = copyOfCore();
  const url = await startedIn(copy);
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\//);
  const demo = `${copy}-demo`;
  assert.ok(existsSync(join(demo, ".git")));
  assert.ok(existsSync(join(demo, "factory", "factory.json")));
  // Before launch: no signals yet.
  assert.ok(!existsSync(join(demo, "factory", "kobble", "signals")));
});

test("a copy with make-environment.ts has its environment made by it", async () => {
  const copy = copyOfCore();
  file(
    join(copy, "scripts", "make-environment.ts"),
    `import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(process.argv[2], { recursive: true });
writeFileSync(process.argv[2] + "/made-by", "make-environment");
`,
  );
  await startedIn(copy);
  assert.equal(
    readFileSync(join(`${copy}-demo`, "made-by"), "utf8"),
    "make-environment",
  );
  assert.ok(!existsSync(join(`${copy}-demo`, ".git")));
});

test("the demo's Kobble has a home of its own and is told nothing of the running one", async () => {
  const copy = copyOfCore();
  await startedIn(copy);
  const told = JSON.parse(
    readFileSync(join(`${copy}-demo`, "told"), "utf8"),
  ) as Record<string, string>;
  assert.equal(told["SOFTWARE_FACTORY_HOME"], `${copy}-home`);
  assert.equal(told["SOFTWARE_FACTORY_RESUME_PROJECTS"], undefined);
  // It sends nothing to the real feedback board.
  assert.equal(told["KOBBLE_TRIAL"], "1");
});

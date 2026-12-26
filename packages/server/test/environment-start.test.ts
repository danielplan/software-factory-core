import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { run } from "@software-factory/core";

import { makeEnvironment } from "../src/app/environment/make.ts";
import { ACME } from "./kobble-factory.ts";
import { waitTime } from "./waiting.ts";

// The environment's products start and answer. The Shop is started the way
// the factory starts a prototype (the start command of factory.json, run in
// a copy, printing FACTORY_URL) and by its kit's own `dev` command; both need
// the Shop's packages, installed from the kit's lock file (a few seconds
// where npm has them in its cache). Where they cannot be installed (no
// network), the test says so and does not pass for the product.

async function installed(shop: string): Promise<boolean> {
  try {
    await run("npm", ["ci", "--prefer-offline", "--no-audit", "--no-fund"], {
      cwd: shop,
    });
    return true;
  } catch {
    return false;
  }
}

async function answers(address: string): Promise<boolean> {
  for (const inTime = waitTime(); inTime();) {
    try {
      if ((await fetch(address)).ok) return true;
    } catch {
      // Not up yet.
    }
    await new Promise((done) => setTimeout(done, 300));
  }
  return false;
}

test("the Shop starts the way a prototype starts, on the demo, and answers", async (t) => {
  const copy = join(mkdtempSync(join(tmpdir(), "env-start-")), "acme");
  makeEnvironment(ACME, copy);
  if (!(await installed(join(copy, "shop")))) {
    t.skip("the Shop's packages could not be installed here");
    return;
  }
  const start = spawn(process.execPath, [join(copy, "prototype-start.mjs")], {
    cwd: copy,
    env: { ...process.env, FACTORY_COPY: copy },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const line = await new Promise<string>((done, fail) => {
      let said = "";
      start.stdout.on("data", (chunk: Buffer) => {
        said += chunk.toString();
        const found = /FACTORY_URL=(\S+)/.exec(said);
        if (found?.[1]) done(found[1]);
      });
      start.on("exit", () => {
        fail(new Error(`It stopped: ${said}`));
      });
    });
    assert.ok(await answers(line));
    const page = await (await fetch(line)).text();
    assert.match(page, /<div id="root">/);
    // The page carries the Shop's own theme.
    const theme = await (await fetch(`${line}src/theme.css`)).text();
    assert.match(theme, /Inter Variable/);
  } finally {
    start.kill("SIGTERM");
  }
});

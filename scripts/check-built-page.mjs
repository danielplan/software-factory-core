// Opens the built page in a real browser: node scripts/check-built-page.mjs
//
// Everything else runs the page from its sources, where names stay as
// written; the build shortens them, and what breaks only then would reach
// people's screens (#1124). The factory runs it as Try it begins, on every
// card that changes the page or what is drawn in it (`tryBuilt` in
// packages/dashboard/product.json). It builds the page (unless the copy's
// start just did, FACTORY_PRODUCTS_BUILT), starts this copy's server on a
// demo project and opens the main pages, a card with buttons, a sketch with
// controls, a prototype's frame, the microphone's worklet and the marketplace
// on a phone in each language. A script error, a stopped card or a phone page
// that scrolls sideways fails it, and it says which. No AI, no GitHub: nothing
// the page would change reaches the server.
//
// A card that adds a page or a new kind of drawing adds it here
// (check-built-page/).

import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { openChromium } from "../packages/server/src/kobble/chromium.ts";
import { writeExploration } from "./check-built-page/demo-board.mjs";
import { checkPages } from "./check-built-page/pages.mjs";

const here = resolve(import.meta.dirname, "..");

function buildPage() {
  const built = spawnSync(
    process.execPath,
    [
      join(here, "node_modules", "vite", "bin", "vite.js"),
      "build",
      "--logLevel",
      "warn",
    ],
    { cwd: join(here, "packages", "dashboard"), stdio: "inherit" },
  );
  if (built.status !== 0) throw new Error("The page could not be built.");
}

const freePort = () =>
  new Promise((done, fail) => {
    const server = createServer();
    server.on("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });

// A home of its own, and no AI: the check never reaches the owner's projects,
// and nothing it opens may start a session.
function ownEnv(temp) {
  const told = Object.entries(process.env).filter(
    ([name]) => !name.startsWith("SOFTWARE_FACTORY_"),
  );
  return {
    ...Object.fromEntries(told),
    SOFTWARE_FACTORY_HOME: join(temp, "home"),
    KOBBLE_TRIAL: "1",
    CLAUDE_PATH: join(temp, "no-claude"),
    CODEX_PATH: join(temp, "no-codex"),
  };
}

async function answers(url, server) {
  for (let tries = 0; tries < 120; tries++) {
    if (server.exitCode !== null) break;
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Not yet.
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error("The server did not answer.");
}

const temp = mkdtempSync(join(tmpdir(), "built-page-check-"));
let server;
let browser;
try {
  if (!process.env.FACTORY_PRODUCTS_BUILT) buildPage();
  const env = ownEnv(temp);
  const project = join(temp, "project");
  const made = spawnSync(
    process.execPath,
    [join(here, "scripts", "make-environment.ts"), project],
    { cwd: here, env, encoding: "utf8" },
  );
  if (made.status !== 0)
    throw new Error(`The demo project was not made:\n${made.stderr}`);
  writeExploration(project);
  const port = await freePort();
  server = spawn(
    process.execPath,
    [
      join(here, "packages", "server", "bin", "software-factory.ts"),
      project,
      "--port",
      String(port),
      "--no-open",
    ],
    { cwd: here, env, stdio: ["ignore", "ignore", "inherit"] },
  );
  const address = `http://127.0.0.1:${port}`;
  await answers(`${address}/api/state`, server);
  browser = await openChromium({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--autoplay-policy=no-user-gesture-required",
    ],
  });
  const problems = await checkPages({ browser, address, project });
  if (problems.length > 0) {
    process.stderr.write(
      `The built page does not work:\n${problems.map((one) => `- ${one}`).join("\n")}\n`,
    );
    process.exitCode = 1;
  } else process.stdout.write("The built page opens and works.\n");
} finally {
  await browser?.close();
  server?.kill();
  rmSync(temp, { recursive: true, force: true });
}

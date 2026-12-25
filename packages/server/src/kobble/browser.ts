// What a kobold that looks at an app works with (the tests, the
// maker, the builder): the products as the factory starts them on this
// computer (the launcher, with the kit's command and port), and a browser:
// Playwright's MCP server, the browser Claude Code's own Playwright
// integration uses, started headless and without a saved profile, over HTTP
// on a free port. A call it does not answer ends at a limit, and it starts
// again (browser-limit.ts).

import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { type AddressInfo, createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

import { FACTORY_FOLDER, type Mcp } from "@software-factory/core";
import { type Launcher, resolveCommand } from "@software-factory/launcher";

import { killTree } from "../processes.ts";
import { NPX } from "../programs.ts";
import { limitedBrowser, type Running } from "./browser-limit.ts";
import { REQUEST_WATCH } from "./request-watch.ts";
import { shotsNamed } from "./shot-names.ts";

// A reason a test cannot go on, said in plain words.
export class TestProblem extends Error {}

// A browser a kobold uses through MCP, at its address. `look`: what its
// open page says now (the accessibility snapshot).
export type Browser = {
  url: string;
  close: () => void;
  look?: () => Promise<string | null>;
};

// The browser as the MCP server a Claude Code session is started with. Its
// tools come with their input rules in the prompt from the start: kept
// behind Claude Code's tool search, an agent's first calls named the wrong
// arguments and were refused (#441).
export function browserMcp(url: string): Mcp {
  return { name: "browser", url, headers: {}, alwaysLoad: true };
}

// How a test wants its browser: the folder its screenshots go to, and the
// language and time zone of the person using it (it-IT, Europe/Rome), so
// dates, numbers and "today" look the way they would to them. The builder
// wants only the folder its files are saved in (its copy), where the
// browser writes nothing of its own: a screenshot named by its full path
// in the copy's run folder (`factory/runs/issue-7-list.png`, the turn's
// prompt says it: copy-products.ts) lands there. A path outside the folder
// is refused, unless the browser may open local files (localFiles).
// Playwright's MCP resolves a named file against its workspace root, the
// folder it runs in, so it runs in that folder (browserFolder).
export type BrowserWish = {
  shots?: string;
  saveIn?: string;
  // Local pages (file://) and paths outside the folder are open to it: the
  // builder's and the check's only, whose agent reads files anyway. One that
  // visits web pages for others (Doodle, personas, try-outs) never gets it.
  localFiles?: boolean;
  // Where a picture given a short name goes (shot-names.ts): the run's
  // folder, where an agent looks for it.
  namesIn?: string;
  locale?: string | null;
  timeZone?: string | null;
};

// An app a persona can be sent into: a product the factory starts with a
// web address.
export type App = { id: string; name: string; does: string };

// The version used; npx keeps it once fetched.
const PLAYWRIGHT_MCP = "@playwright/mcp@0.0.85";
const READY_MS = 60_000;
// Fetching Chromium once: about 150 MB.
const INSTALL_MS = 10 * 60_000;

// The products the factory starts with a web address: the apps a persona
// can be sent into. None while the launcher cannot be read.
export function appsOf(launcher: () => Launcher): App[] {
  try {
    return webApps(launcher).map((part) => ({
      id: part.id,
      name: part.name,
      does: part.does,
    }));
  } catch {
    return [];
  }
}

const webApps = (launcher: () => Launcher) =>
  launcher()
    .state()
    .filter((part) => part.area === "products" && part.link);

// The address of the product (or the first with a web address), started
// when it is not running yet.
export async function appAddress(
  launcher: () => Launcher,
  product: string | null = null,
): Promise<string> {
  const apps = webApps(launcher);
  const app = product ? apps.find((part) => part.id === product) : apps[0];
  if (!app?.link)
    throw new TestProblem(
      product
        ? `Tests need the app “${product}”, and the factory has no app by that name.`
        : "Tests need an app the factory starts with a web address; there is none.",
    );
  if (app.light !== "running") {
    await launcher().start(app.id);
    const now = launcher()
      .state()
      .find((part) => part.id === app.id);
    if (now?.light !== "running") {
      const why = now?.problem ? `: ${now.problem.title}` : ".";
      throw new TestProblem(
        `Tests need ${app.name} running on this computer, and it did not start${why}`,
      );
    }
  }
  return app.link;
}

export async function playwrightBrowser(
  asked: BrowserWish = {},
): Promise<Browser> {
  // A browser that is not there is found out now, not on the first page.
  const choice = await usableBrowser();
  const { wish, own } = withOwnFolder(asked);
  const cwd = browserFolder(wish);
  const options = [...choice, ...browserOptions(wish)];
  const removeOwn = () => {
    if (own) rmSync(own, { recursive: true, force: true });
  };
  let limited: Browser;
  try {
    limited = await limitedBrowser(() => startServer(options, cwd));
  } catch (error) {
    removeOwn();
    throw new TestProblem(
      `Tests need a browser (Playwright's MCP server, via npx ${PLAYWRIGHT_MCP}) and it did not start: ${error instanceof Error ? error.message : String(error)}.`,
    );
  }
  const browser = {
    url: limited.url,
    look: limited.look,
    close: () => {
      limited.close();
      removeOwn();
    },
  };
  return wish.namesIn && cwd
    ? await shotsNamed(browser, {
        root: cwd,
        short: wish.namesIn,
        unnamed: ownFilesIn(cwd),
      })
    : browser;
}

// Playwright's MCP server on a free port, once it answers.
async function startServer(
  options: string[],
  cwd: string | undefined,
): Promise<Running> {
  const port = await freePort();
  // Through Node's own npx script, which Windows finds too.
  const { file, args } = resolveCommand([
    NPX,
    "--yes",
    PLAYWRIGHT_MCP,
    "--headless",
    "--isolated",
    // On IPv4, like the factory's servers and freePort. Left to itself it
    // listens on localhost's IPv6 address, where the same port number can
    // still be free while a factory server holds it on IPv4: what then asks
    // that server by "localhost" reaches the browser.
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    ...options,
  ]);
  const child = spawn(file, args, {
    stdio: "ignore",
    windowsHide: true,
    ...(cwd ? { cwd } : {}),
  });
  const close = () => {
    child.kill();
  };
  const url = `http://127.0.0.1:${String(port)}/mcp`;
  const failed = new Promise<never>((_, reject) => {
    child.once("error", (error) => {
      reject(error);
    });
    child.once("exit", () => {
      reject(new Error("it stopped"));
    });
  });
  try {
    await Promise.race([answering(url), failed]);
  } catch (error) {
    close();
    throw error;
  }
  return {
    url,
    close,
    kill: () => {
      if (child.pid !== undefined) void killTree(child.pid);
    },
  };
}

// Where each system keeps Google Chrome, the browser the MCP server opens
// unless told another.
export function chromeInstalled(
  platform: NodeJS.Platform = process.platform,
  env: NodeJS.ProcessEnv = process.env,
  home: string = homedir(),
  exists: (file: string) => boolean = existsSync,
): boolean {
  const mac = "Google Chrome.app/Contents/MacOS/Google Chrome";
  const windows = join("Google", "Chrome", "Application", "chrome.exe");
  const roots = [env.PROGRAMFILES, env["PROGRAMFILES(X86)"], env.LOCALAPPDATA];
  const places: Record<string, string[]> = {
    darwin: [join("/Applications", mac), join(home, "Applications", mac)],
    win32: roots.flatMap((root) => (root ? [join(root, windows)] : [])),
  };
  const found = places[platform] ?? ["/opt/google/chrome/chrome"];
  return found.some(exists);
}

// Chromium, Playwright's own build of it, fetched once and kept in its
// cache: needs no administrator rights, unlike installing Chrome.
let chromiumInstalled: Promise<void> | null = null;

function installChromium(): Promise<void> {
  chromiumInstalled ??= fetchChromium().catch((error: unknown) => {
    chromiumInstalled = null;
    throw error;
  });
  return chromiumInstalled;
}

function fetchChromium(): Promise<void> {
  const { file, args } = resolveCommand([
    NPX,
    "--yes",
    PLAYWRIGHT_MCP,
    "install-browser",
    "chromium",
  ]);
  return new Promise((done, fail) => {
    const child = spawn(file, args, {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      timeout: INSTALL_MS,
    });
    let said = "";
    const keep = (chunk: Buffer) => {
      said = (said + chunk.toString()).slice(-600);
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.once("error", fail);
    child.once("exit", (code, signal) => {
      if (code === 0) done();
      else
        fail(
          new Error(
            signal
              ? `it took longer than ${String(INSTALL_MS / 60_000)} minutes and was stopped`
              : said.trim() || `it stopped with code ${String(code)}`,
          ),
        );
    });
  });
}

// The options that give a browser that is there. Google Chrome when the
// computer has it, as before; otherwise Chromium, installed here first. Told
// plainly when that fails, with the command to run, never found out on the
// first page the agent opens, when it falls back to the shell and carries on
// without a picture (#606).
export async function usableBrowser(
  from: { chrome: () => boolean; install: () => Promise<void> } = {
    chrome: () => chromeInstalled(),
    install: installChromium,
  },
): Promise<string[]> {
  if (from.chrome()) return [];
  try {
    await from.install();
  } catch (error) {
    throw new TestProblem(
      `Tests need a browser, and this computer has no Chrome. Installing Chromium for them failed: ${error instanceof Error ? error.message : String(error)}. Install it by hand with: npx ${PLAYWRIGHT_MCP} install-browser chromium`,
    );
  }
  return ["--browser", "chromium"];
}

// A browser asked for without a folder (Doodle's, in an exploration) gets
// a temporary one of its own, outside the project, removed when it closes:
// run in the factory's own folder, a screenshot it saved by name landed in
// the project (`x19-entry.png` next to `package.json`).
export function withOwnFolder(
  wish: BrowserWish,
  makeFolder: () => string = () =>
    mkdtempSync(join(tmpdir(), "factory-browser-")),
): { wish: BrowserWish; own: string | null } {
  if (browserFolder(wish)) return { wish, own: null };
  const own = makeFolder();
  return { wish: { ...wish, saveIn: own }, own };
}

// The folder the browser runs in, its workspace root: a file it is asked
// to save by a short name (`factory/runs/issue-7-list.png`) lands there,
// whatever folder the agent's shell is in, and one outside it is refused. The builder's copy, or the test's screenshots folder; none: a
// temporary folder of its own (withOwnFolder).
export function browserFolder(wish: BrowserWish): string | undefined {
  return wish.saveIn ?? wish.shots;
}

// The options for the wish: the screenshots' folder, and a configuration
// file (written in that folder) with the language and time zone.
export function browserOptions(wish: BrowserWish): string[] {
  if (!wish.shots)
    return [
      ...(wish.saveIn ? ["--output-dir", ownFilesIn(wish.saveIn)] : []),
      ...(wish.localFiles ? ["--allow-unrestricted-file-access"] : []),
    ];
  // The failed requests reported to the console (request-watch.ts).
  const watch = join(wish.shots, "watch-requests.js");
  writeFileSync(watch, REQUEST_WATCH);
  const options = ["--output-dir", wish.shots, "--init-script", watch];
  const context = {
    ...(wish.locale ? { locale: wish.locale } : {}),
    ...(wish.timeZone ? { timezoneId: wish.timeZone } : {}),
  };
  if (Object.keys(context).length === 0) return options;
  const config = join(wish.shots, "browser.json");
  writeFileSync(
    config,
    JSON.stringify({ browser: { contextOptions: context } }, null, 2),
  );
  return [...options, "--config", config];
}

// Where the browser writes what nobody named (its page-*.yml snapshots,
// a screenshot without a name): in a copy with a factory folder, the
// builders' scratch folder, which git ignores, so they do not pile up at
// the project's top; elsewhere the folder itself. A file named by its
// path in the copy still lands there: the copy is the browser's workspace.
export function ownFilesIn(folder: string): string {
  return existsSync(join(folder, FACTORY_FOLDER))
    ? join(folder, FACTORY_FOLDER, "scratch", "browser")
    : folder;
}

async function answering(url: string): Promise<void> {
  const until = Date.now() + READY_MS;
  while (Date.now() < until) {
    try {
      await fetch(url, { signal: AbortSignal.timeout(2_000) });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error("it did not answer within a minute");
}

// A port nobody uses now: the system picks one, and it is given back.
async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((done, fail) => {
    probe.once("error", fail).listen({ port: 0, host: "127.0.0.1" }, done);
  });
  const { port } = probe.address() as AddressInfo;
  await new Promise((done) => probe.close(done));
  return port;
}

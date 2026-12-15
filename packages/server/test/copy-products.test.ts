import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { allKits } from "@software-factory/kits";

import { copyParts } from "../src/extensions/factory/builder/copy-servers.ts";

import {
  builderScreenshots,
  ownStepPrompt,
  browserMissing,
  ownStepTurn,
  productsSection,
  runsFolderOf,
  screenshotsActivity,
  screenshotsSection,
  turnBrowser,
  withScreenshots,
} from "../src/extensions/factory/builder/copy-products.ts";
import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import { beforeAnswer } from "../src/extension-guides.ts";
import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";

// The feature check is told its copy's products, how to start them and
// where they answer, so it never goes looking for servers (#381).

const available = { extensions: KOBBLE_EXTENSIONS, kits: allKits };

function copyWithShop(): string {
  const copy = mkdtempSync(join(tmpdir(), "copy-products-"));
  const shop = join(copy, "shop");
  mkdirSync(join(copy, "factory"), { recursive: true });
  mkdirSync(shop, { recursive: true });
  writeFileSync(
    join(copy, "factory", "factory.json"),
    JSON.stringify({
      name: "Beta",
      kits: ["react-web-app"],
      products: ["shop"],
    }),
  );
  writeFileSync(
    join(shop, "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
    }),
  );
  return copy;
}

test("a step that tries the product is told each product's command, folder and address", () => {
  const section = productsSection(copyWithShop(), available);
  assert.match(section, /## Your copy's products/);
  assert.match(section, /\*\*Shop\*\*/);
  assert.match(section, /npm run dev/);
  assert.match(section, /`shop`/);
  // On the copy's own port when it has a place (copy-servers.test.ts).
  assert.match(section, /http:\/\/127\.0\.0\.1:\d+/);
  assert.match(section, /never read the factory's settings/);
  const prompt = beforeAnswer("Task\n\n## Your answer\n\nEnd.", section);
  assert.ok(
    prompt.indexOf("Your copy's products") < prompt.indexOf("## Your answer"),
  );
});

// The products the factory started for the step are said with where they
// run (#394).
test("a step is told the products the factory started for it", () => {
  const copy = copyWithShop();
  const running = productsSection(copy, available, [
    { id: "shop", address: "http://127.0.0.1:20099/" },
  ]);
  assert.match(
    running,
    /\*\*Shop\*\* \(`shop`\): running at http:\/\/127\.0\.0\.1:20099\//,
  );
  assert.match(running, /Never start them yourself/);
  // Without the factory having started it, its command is given.
  assert.match(productsSection(copy, available), /npm run dev/);
});

// A product declares how its stand-ins are switched on; the factory turns
// them on for the feature check's copy only.
function copyWithStandIns(): string {
  const copy = copyWithShop();
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "react-web-app",
      port: 4711,
      standIns: {
        about: "The AI answers are pretend; the code host is a fake board.",
        env: { PRETEND_AI: "1", FAKE_BOARD: "{copy}/fake" },
      },
    }),
  );
  return copy;
}

test("stand-ins are on in the feature check's products and off everywhere else", () => {
  const copy = copyWithStandIns();
  const shop = (parts: ReturnType<typeof copyParts>) =>
    parts.find((part) => part.id === "shop");
  assert.equal(shop(copyParts(copy, available))?.env?.PRETEND_AI, undefined);
  const on = shop(copyParts(copy, available, { standIns: true }));
  assert.equal(on?.env?.PRETEND_AI, "1");
  assert.equal(on.env.FAKE_BOARD, `${copy}/fake`);
  // A product without any is left as it is.
  const plain = copyWithShop();
  assert.equal(
    shop(copyParts(plain, available, { standIns: true }))?.env?.PRETEND_AI,
    undefined,
  );
});

test("the check is told which stand-ins run, and only for products it started", () => {
  const copy = copyWithStandIns();
  const running = productsSection(copy, available, [
    { id: "shop", address: "http://127.0.0.1:20099/" },
  ]);
  assert.match(running, /Stand-ins are switched on/);
  assert.match(running, /the code host is a fake board/);
  assert.doesNotMatch(productsSection(copy, available), /Stand-ins/);
  assert.doesNotMatch(productsSection(copy, available, []), /Stand-ins/);
});

test("a copy whose factory cannot be read, or has no products, adds nothing", () => {
  const empty = mkdtempSync(join(tmpdir(), "copy-products-"));
  assert.equal(productsSection(empty, available), "");
  assert.equal(beforeAnswer("Task", ""), "Task");
});

test("the feature check's own prompt carries its copy's products before its answer", async () => {
  const copy = copyWithShop();
  const card = {
    number: 7,
    title: "List",
    url: "https://example.com/7",
    body: "Show the list.",
    thread: [],
  } as unknown as BoardCard;
  const prompt = await ownStepPrompt(
    { card, available, at: { build: () => Promise.resolve({ path: copy }) } },
    { name: "Check the feature", about: "Try it.", skill: "check-feature" },
    { report: null },
    { resume: false },
  );
  assert.match(prompt, /in a conversation of your own/);
  assert.ok(
    prompt.indexOf("Your copy's products") < prompt.indexOf("## Your answer"),
  );
});

// A turn with a browser is told the full path its screenshots go to: the
// browser reads a short name from the copy's top folder, not from the
// product folder the agent's shell is in (#387).
test("a turn's screenshots go to the run's folder in its copy, by full path", () => {
  const copy = copyWithShop();
  mkdirSync(join(copy, "factory", "runs"));
  mkdirSync(join(copy, "runs"));
  const runs = join(copy, "factory", "runs");
  assert.equal(runsFolderOf(copy), runs);
  const section = screenshotsSection(copy, 7);
  assert.match(section, /## Your screenshots/);
  assert.ok(section.includes(`\`${join(runs, "issue-7-<what>.png")}\``));
  assert.match(section, /never from the folder your shell is in/);
  // A ready way to take one and look at it (#400).
  assert.match(section, /`browser_take_screenshot` with `filename`/);
  assert.match(section, /with Read/);
  // Any file the browser reads, a helper script too, is inside the copy: its
  // scratch folder is named (#441).
  const scratch = join(copy, "factory", "scratch");
  assert.ok(section.includes(`\`${scratch}\``));
  assert.match(section, /helper script/);
  const shown = withScreenshots("Task", copy, 7, { browser: browser() });
  assert.match(shown, /## Your screenshots/);
  assert.doesNotMatch(shown, /No screenshots this turn/);
});

function browser() {
  return { url: "http://localhost:1/mcp", close: () => {} };
}

// A turn whose browser did not start is told plainly what to do instead, so
// it does not build a screenshot tool of its own (#421).
test("a turn without a browser is told: no screenshots, say what you saw, build no tool, and say so in the Result", () => {
  const copy = copyWithShop();
  const prompt = withScreenshots("Task\n\n## Your answer\nEnd.", copy, 7, {
    browser: null,
    why: "it did not start",
  });
  assert.match(prompt, /## No screenshots this turn/);
  assert.match(prompt, /it did not start/);
  assert.match(prompt, /never write a script, a test or a temporary file/);
  assert.match(prompt, /in words/);
  assert.match(prompt, /in the Result/);
  assert.doesNotMatch(prompt, /## Your screenshots/);
  assert.ok(
    prompt.indexOf("No screenshots") < prompt.indexOf("## Your answer"),
  );
});

test("a browser that does not start is tried once more before the turn goes without", async () => {
  const told: string[] = [];
  let tries = 0;
  const got = await turnBrowser(
    {
      browser: () => {
        tries++;
        return tries === 1
          ? Promise.reject(new Error("no port"))
          : Promise.resolve(browser());
      },
      wait: () => Promise.resolve(),
    },
    "/copy",
    (line) => told.push(line),
  );
  assert.equal(tries, 2);
  assert.ok(got.browser);
  assert.deepEqual(told, []);
});

test("a browser that fails twice leaves the turn without one, and the activity says why", async () => {
  const told: string[] = [];
  let tries = 0;
  const got = await turnBrowser(
    {
      browser: () => {
        tries++;
        return Promise.reject(new Error("no port"));
      },
      wait: () => Promise.resolve(),
    },
    "/copy",
    (line) => told.push(line),
  );
  assert.equal(tries, 2);
  assert.equal(got.browser, null);
  assert.match(got.why, /no port/);
  assert.equal(told.length, 1);
  assert.match(told[0] ?? "", /No browser this turn.*no port/);
});

test("a factory with no browser at all says so to the turn too", async () => {
  const got = await turnBrowser({}, "/copy", () => {});
  assert.equal(got.browser, null);
  assert.match(got.why, /no browser/);
});

// A feature check with no browser used to fall back to the shell, take no
// screenshots and still end `done`, unseen (#606).
test("a turn that must look at a page and has no browser is not run: it answers blocked, with why", () => {
  const none = { browser: null, why: "Chrome is not installed" };
  const answer = browserMissing(none, true);
  assert.ok(answer);
  assert.equal(answer.status, "blocked");
  assert.match(answer.text, /Chrome is not installed/);
  assert.match(answer.text, /did not run/);
  // Not when the turn needs no page, or has its browser.
  assert.equal(browserMissing(none, false), null);
  assert.equal(browserMissing({ browser: browser() }, true), null);
});

test("a project whose factory keeps no runs folder saves in its own runs/", () => {
  const copy = mkdtempSync(join(tmpdir(), "copy-products-"));
  assert.equal(runsFolderOf(copy), join(copy, "factory", "runs"));
  mkdirSync(join(copy, "runs"));
  assert.equal(runsFolderOf(copy), join(copy, "runs"));
});

// The products did not start: the check's agent is not run, and the step is
// stopped with why (the launcher's words and the products' output).
test("a check whose copy's screen does not start is stopped with the reason, and the agent does not run", async () => {
  const copy = copyWithShop();
  let ran = false;
  const turn = await ownStepTurn(
    {
      card: { number: 3, title: "T", body: "", thread: [], url: "u" } as never,
      available,
      at: { build: () => Promise.resolve({ path: copy }) },
      onActivity: () => {},
      agent: () => {
        ran = true;
        return Promise.resolve("never");
      },
    },
    { name: "Check the feature", about: "Checks it." },
    { report: null },
    { id: "c", resume: false },
  );
  assert.equal(ran, false);
  assert.ok("stopped" in turn);
  assert.match(turn.stopped, /could not start the copy's products/);
  assert.match(turn.stopped, /\*\*Shop\*\*/);
});

// The check was told nothing about the builder's pictures, so it opened
// ones the run file named but that were never saved, three times (#415).
function copyWithRun(run: string, saved: string[]): string {
  const copy = copyWithShop();
  const runs = join(copy, "factory", "runs");
  mkdirSync(runs, { recursive: true });
  writeFileSync(join(runs, "issue-7-list.md"), run);
  for (const name of saved) writeFileSync(join(runs, name), "png");
  return copy;
}

test("the builder's screenshots are listed, and a picture the run file names but is not there is missing", () => {
  const copy = copyWithRun(
    [
      "![the list](factory/runs/issue-7-list.png)",
      "![empty](factory/runs/issue-7-empty.png)",
      "![web](https://example.com/outside.png)",
    ].join("\n"),
    ["issue-7-list.png", "issue-7-other.png", "issue-8-elsewhere.png"],
  );
  const found = builderScreenshots(copy, 7);
  assert.deepEqual(
    found.saved.map((path) => path.replace(copy, "")),
    ["/factory/runs/issue-7-list.png", "/factory/runs/issue-7-other.png"],
  );
  assert.deepEqual(found.missing, ["factory/runs/issue-7-empty.png"]);
});

test("the check's prompt lists the saved pictures and names the missing ones, so it takes its own without retrying", async () => {
  const copy = copyWithRun("![gone](factory/runs/issue-7-gone.png)", [
    "issue-7-list.png",
  ]);
  const card = { number: 7, title: "List", body: "", thread: [] } as never;
  const ask = (dir: string) =>
    ownStepPrompt(
      { card, available, at: { build: () => Promise.resolve({ path: dir }) } },
      { name: "Check the feature", about: "Try it.", skill: "check-feature" },
      { report: null },
      { resume: false },
    );
  const prompt = await ask(copy);
  assert.match(prompt, /## The builder's screenshots/);
  assert.match(prompt, /issue-7-list\.png/);
  assert.match(prompt, /not in your copy[^]*issue-7-gone\.png/);
  assert.match(prompt, /take your own[^]*do not try to open it again/);
  assert.ok(
    prompt.indexOf("The builder's screenshots") <
      prompt.indexOf("## Your answer"),
  );
  // None saved: it says so.
  const none = await ask(copyWithRun("No pictures.", []));
  assert.match(none, /left no screenshots/);
});

test("the card's activity says how many screenshots the builder left", () => {
  const some = builderScreenshots(copyWithRun("x", ["issue-7-a.png"]), 7);
  assert.match(screenshotsActivity(some), /1 screenshot\b/);
  const none = builderScreenshots(copyWithRun("![a](issue-7-a.png)", []), 7);
  assert.match(screenshotsActivity(none), /no screenshots/);
  assert.match(screenshotsActivity(none), /1 named in the run file: missing/);
});

// Where the factory keeps pictures (`factory/runs/`) and where the project
// keeps its run files (`runs/`) can differ, as in Kobble's own repository.
test("a run file in the project's runs/ is read although the pictures go to the factory's folder", () => {
  const copy = copyWithRun("x", ["issue-7-list.png"]);
  mkdirSync(join(copy, "runs"));
  writeFileSync(
    join(copy, "runs", "issue-7-list.md"),
    "![gone](factory/runs/issue-7-gone.png) ![here](factory/runs/issue-7-list.png)",
  );
  const found = builderScreenshots(copy, 7);
  assert.deepEqual(found.missing, ["factory/runs/issue-7-gone.png"]);
  assert.equal(found.saved.length, 1);
});

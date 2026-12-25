import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  browserMissing,
  productsSection,
  screenshotsSection,
  turnBrowser,
  withScreenshots,
} from "../src/extensions/factory/builder/copy-products.ts";
import { runsFolderOf } from "../src/extensions/factory/builder/run-folder.ts";
import { ownTurn } from "../src/extensions/factory/builder/try-turn.ts";
import { beforeAnswer } from "../src/extension-guides.ts";

import { available, copyWithShop } from "./copy-with-shop.ts";

// The feature check is told its copy's products, how to start them and
// where they answer, so it never goes looking for servers (#381).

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
    { id: "shop", address: "http://127.0.0.1:20099/", screen: true },
  ]);
  assert.match(
    running,
    /\*\*Shop\*\* \(`shop`\): running at http:\/\/127\.0\.0\.1:20099\//,
  );
  assert.match(running, /Never start them yourself/);
  // Without the factory having started it, its command is given.
  assert.match(productsSection(copy, available), /npm run dev/);
});

test("a copy whose factory cannot be read, or has no products, adds nothing", () => {
  const empty = mkdtempSync(join(tmpdir(), "copy-products-"));
  assert.equal(productsSection(empty, available), "");
  assert.equal(beforeAnswer("Task", ""), "Task");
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
test("a turn without a browser is told: no screenshots, say what you saw, build no tool, and say so on the card's page", () => {
  const copy = copyWithShop();
  const prompt = withScreenshots("Task\n\n## Your answer\nEnd.", copy, 7, {
    browser: null,
    why: "it did not start",
  });
  assert.match(prompt, /## No screenshots this turn/);
  assert.match(prompt, /it did not start/);
  assert.match(prompt, /never write a script, a test or a temporary file/);
  assert.match(prompt, /in words/);
  assert.match(prompt, /on the card.s page/);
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
test("a turn that must look at a page and has no browser is not run: it reports missing browser setup", () => {
  const none = { browser: null, why: "Chrome is not installed" };
  const answer = browserMissing(none, true);
  assert.ok(answer);
  assert.equal(answer.status, "setup");
  assert.match(answer.text, /Chrome is not installed/);
  assert.match(answer.text, /Nothing was tried on screen/);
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

// The products did not start: Try it still runs, told why, so what the change
// and its tests show is looked at.
test("Try it runs when its copy's screen does not start, told why", async () => {
  const copy = copyWithShop();
  const prompts: string[] = [];
  const answer = await ownTurn(
    {
      card: {
        number: 3,
        title: "T",
        body: "",
        thread: [],
        url: "u",
        labels: [],
      } as never,
      available,
      at: {
        name: "card-3",
        build: () => Promise.resolve({ path: copy } as never),
      },
      onActivity: () => {},
      agent: (prompt: string) => {
        prompts.push(prompt);
        return Promise.resolve({ status: "done", text: "" });
      },
    } as never,
    { step: "try", report: null, facts: [] },
    { id: "c", resume: false },
  );
  assert.equal(answer.status, "done");
  assert.equal(prompts.length, 1);
  assert.match(prompts[0] ?? "", /The app did not start this time/);
  assert.match(prompts[0] ?? "", /\*\*Shop\*\*/);
});
